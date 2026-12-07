import { creatorPoolEnabled } from "./lib/creatorPool";
import { enqueueCreatorMatching } from "./lib/creatorMatching";
import { preparedMediaContentKey } from "../packages/social/prepared-post";
import { readAdminProcessingAllowance } from "./lib/adminProcessingAllowance";
import { z } from "zod";
import { usablePostHeadline } from "../packages/sources/display";
import { v } from "convex/values";
import { engagementEnabled } from "./lib/postEngagement";
import { readPostEngagement } from "./lib/postEngagementRead";
import { query, internalQuery } from "./_generated/server";
import { mutation, internalMutation } from "./lib/projectedMutations";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { writeAccess, access } from "./lib";
import { captureAuthorized, digest, reserve } from "./product";
import { ensure, containsSecret, PolicyError } from "../packages/policy";
import {
  privateCloudMediaIdentity,
  privateCloudMediaCanonicalMatches,
} from "../packages/social/contracts";
import {
  validatePreparedEvidence,
  preparedAnalysisInstructions,
  preparationStages,
} from "../packages/contracts/prepared-evidence";
import { neutralCloudObservations } from "../packages/contracts/cloud-catalog";
import {
  analysisVersionOutput,
  validateVersionOutput,
  versionLimits,
  retainedAnalysisInstructions,
} from "../packages/contracts/analysis-versions";
import { canonicalJson } from "../packages/contracts/canonical-json.mjs";
import { insertAsset } from "./lib/storageUsage";
import { savedCloudRoute, savedCloudGrantCurrent } from "./lib/workCloudSave";
import { notifyVersionWaiting } from "./lib/assistantEvents";
import { admitCloudMediaJob } from "./lib/workCloudAdmission";
import {
  freezeAnalysisBaseline,
  preparedEvidenceForSource,
  verifyRetainedAssets,
} from "./lib/analysisHistory";
import { postDisplayTitle } from "../packages/sources/display";
import { postThumbnailCandidates } from "../packages/sources/thumbnail";
import { apiTranscriptResponse } from "../packages/contracts/transcription";
import { preparedServiceRunPolicy } from "./lib/preparedServicePolicy";
import { requirePaidProcessing } from "./lib/paidProcessing";
import { settlePreparedCredits } from "./lib/preparedCredits";
import { markProviderDispatch } from "./lib/providerFunding";
import { requireProCatalogAccess } from "./lib/catalogEntitlement";
import { sourceRetained } from "./lib/sourceAuthority";
import { openAiRunAuthority, reserveOpenAiGeneration } from "./lib/openAiGrant";
import { stopPreparedAttempt } from "./lib/preparedLifecycle";
import { preparationIssue } from "../packages/sources/preparation-issues";

const policySchema = z.strictObject({
  id: z.string().min(8).max(80),
  subject: z.string(),
  canonical: z.string().url(),
  maximumRuns: z.number().int().min(1).max(8),
  maximumFreshPreparations: z.number().int().min(1).max(4).optional(),
  maximumGatewayAnalyses: z.number().int().min(1).max(2).optional(),
  maximumApiUsd: z.number().min(0.02).max(0.05),
  expiresAt: z.number().int(),
  contributorAllowed: z.literal(true),
  executor: z.enum(["gateway", "work_cloud"]),
  reuseEvidenceFromRunId: z.string().min(1).max(100).optional(),
});

const rejectedGeneration = z.object({
  id: z.string().regex(/^gen_[A-Za-z0-9]{20,80}$/),
  created_at: z.string().max(50),
  model: z.literal("meta/muse-spark-1.3-contributor"),
  provider_name: z.literal("meta"),
  finish_reason: z.literal("error"),
  total_cost: z.literal(0),
  upstream_inference_cost: z.literal(0),
  tokens_prompt: z.literal(0),
  tokens_completion: z.literal(0),
  native_tokens_prompt: z.literal(0),
  native_tokens_completion: z.literal(0),
});

function gatewayDeadline(run: Doc<"mediaPreparations">) {
  const retry = run.receipt?.gatewayRetry;
  return retry?.state === "claimed" &&
    retry.evidenceId === run.evidenceId &&
    [0.02, 0.03].includes(retry.maximumApiUsd) &&
    Number.isSafeInteger(retry.claimedAt) &&
    retry.claimedAt >= run.createdAt &&
    Number.isSafeInteger(retry.deadline) &&
    retry.deadline > retry.claimedAt &&
    retry.deadline <= retry.claimedAt + 180000
    ? retry.deadline
    : run.deadline;
}

export function preparedPolicy(subject: string, canonical: string) {
  if (!process.env.PREPARED_MEDIA_ALPHA_JSON) return null;
  const policy = policySchema.parse(
    JSON.parse(process.env.PREPARED_MEDIA_ALPHA_JSON),
  );
  return policy.subject === subject &&
    policy.expiresAt > Date.now() &&
    privateCloudMediaCanonicalMatches(
      canonical,
      privateCloudMediaIdentity(policy.canonical).url,
    )
    ? policy
    : null;
}

async function current(ctx: QueryCtx, id: Id<"mediaPreparations">) {
  const run = await ctx.db.get(id),
    source = run ? await ctx.db.get(run.sourceId) : null;
  ensure(
    run &&
      source &&
      source.organizationId === run.organizationId &&
      source.generation === run.generation &&
      source.state !== "deleted" &&
      source.rightsAttested &&
      sourceRetained(source.sourceRetentionUntil) &&
      process.env.RESTORE_LOCK !== "true" &&
      privateCloudMediaCanonicalMatches(source.canonical, run.canonical),
    "APPROVAL_STALE",
    "The preparation or source authority changed.",
  );
  const actor = await ctx.db.get(run.actor),
    org = await ctx.db.get(run.organizationId);
  const member = await ctx.db
    .query("memberships")
    .withIndex("by_pair", (q) =>
      q.eq("organizationId", run.organizationId).eq("userId", run.actor),
    )
    .unique();
  ensure(
    actor?.status === "active" &&
      org?.status === "active" &&
      member?.role === "owner",
    "FORBIDDEN",
    "The preparation owner no longer has access.",
  );
  return { run, source, actor, org };
}

async function active(ctx: QueryCtx, id: Id<"mediaPreparations">) {
  const c = await current(ctx, id);
  if (c.run.receipt?.admission?.version === "prepared-service-admission-v1") {
    if (
      c.run.receipt.creatorPoolId &&
      ["queued", "evidence_ready"].includes(c.run.state)
    ) {
      const poolId = ctx.db.normalizeId(
        "creatorPoolRuns",
        c.run.receipt.creatorPoolId,
      );
      const pool = poolId ? await ctx.db.get(poolId) : null;
      const follow = pool
        ? await ctx.db
            .query("creatorFollows")
            .withIndex("by_actor_workspace_creator", (q) =>
              q
                .eq("actorId", c.actor._id)
                .eq("organizationId", c.org._id)
                .eq("creatorKey", pool.creatorKey),
            )
            .unique()
        : null;
      ensure(
        pool &&
          pool.runId === id &&
          pool.sponsorId === c.actor._id &&
          pool.state === "active" &&
          creatorPoolEnabled(pool.creatorKey) &&
          follow?.state === "following" &&
          follow.sponsor,
        "APPROVAL_STALE",
        "The creator sponsorship is no longer enabled.",
      );
    }
    ensure(
      c.run.deadline > Date.now(),
      "APPROVAL_STALE",
      "The prepared job deadline elapsed.",
    );
    await requireProCatalogAccess(ctx, c.org._id);
    const policy = preparedServiceRunPolicy(c.run, c.actor);
    if (policy.paidCustomer)
      await requirePaidProcessing(ctx, c.actor, c.org._id);
    if (c.run.receipt?.admission?.quote?.openAi)
      await openAiRunAuthority(c.run, c.actor.subject);
    return { ...c, policy };
  }
  const policy = preparedPolicy(c.actor.subject, c.run.canonical);
  ensure(
    c.run.deadline > Date.now() &&
      policy?.id === c.run.policyId &&
      policy.executor === c.run.executor &&
      policy.maximumApiUsd >= c.run.maximumApiUsd,
    "APPROVAL_STALE",
    "The bounded preparation policy changed or expired.",
  );
  return { ...c, policy };
}

function returnedGatewayPreparation(run: Doc<"mediaPreparations">) {
  const a = run.receipt?.analysis;
  return (
    run.executor === "gateway" &&
    run.state === "unknown" &&
    run.evidenceId &&
    run.receipt?.preparation?.stopAcknowledged === true &&
    a?.model === "meta/muse-spark-1.3-contributor" &&
    a.provider === "meta" &&
    /^gen_[A-Za-z0-9]{20,80}$/.test(a.requestId ?? "") &&
    Number.isSafeInteger(a.startedAt) &&
    Number.isSafeInteger(a.completedAt) &&
    a.startedAt >= run.createdAt &&
    a.completedAt >= a.startedAt &&
    a.completedAt <= Date.now() &&
    Number.isFinite(a.rateEstimateUsd) &&
    a.rateEstimateUsd >= 0 &&
    a.rateEstimateUsd <= run.maximumApiUsd
  );
}

export async function queuePreparedComparison(
  ctx: MutationCtx,
  source: Doc<"sources">,
  actor: Doc<"users">,
  key: string,
) {
  const policy = preparedPolicy(actor.subject, source.canonical);
  if (!policy) return null;
  ensure(
    /^[A-Za-z0-9_-]{8,64}$/.test(key),
    "INVALID_INPUT",
    "Use a bounded preparation key.",
  );
  const existing = await ctx.db
    .query("mediaPreparations")
    .withIndex("by_org_source_key", (q) =>
      q
        .eq("organizationId", source.organizationId)
        .eq("sourceId", source._id)
        .eq("key", key),
    )
    .unique();
  if (existing) return existing._id;
  const prior = await ctx.db
    .query("mediaPreparations")
    .withIndex("by_actor_policy", (q) =>
      q.eq("actor", actor._id).eq("policyId", policy.id),
    )
    .take(9);
  const explicitReturnedReuse = policy.reuseEvidenceFromRunId
    ? prior.find(
        (r) =>
          r._id === policy.reuseEvidenceFromRunId &&
          returnedGatewayPreparation(r),
      )
    : null;
  ensure(
    prior.length < policy.maximumRuns &&
      !prior.some(
        (r) =>
          !["ready", "failed"].includes(r.state) &&
          r._id !== explicitReturnedReuse?._id,
      ),
    "QUOTA_EXCEEDED",
    "The bounded preparation comparison is already used or unresolved.",
  );
  ensure(
    policy.reuseEvidenceFromRunId ||
      prior.filter((r) => !r.receipt?.reusedPreparation).length <
        (policy.maximumFreshPreparations ?? Math.min(4, policy.maximumRuns)),
    "QUOTA_EXCEEDED",
    "The separate fresh-preparation allowance is used.",
  );
  ensure(
    policy.executor !== "gateway" ||
      (policy.reuseEvidenceFromRunId
        ? prior.filter((r) => r.executor === "gateway" && r.receipt?.analysis)
            .length < (policy.maximumGatewayAnalyses ?? 1)
        : !prior.some(
            (r) =>
              r.executor === "gateway" &&
              !(
                r.state === "failed" &&
                knownReturnedPreparationFailure(
                  { ...r, state: r.receipt?.failure?.stage },
                  r.receipt?.failure?.code,
                )
              ),
          )),
    "QUOTA_EXCEEDED",
    "The single approved Muse comparison is already reserved.",
  );
  ensure(
    !source.pendingAnalysisAttemptId &&
      !["queued", "running", "recovering", "unknown"].includes(
        source.personalAnalysis?.state ?? "",
      ) &&
      source.kind === "url" &&
      source.rightsAttested,
    "SOURCE_BUSY",
    "Preserve the existing source execution.",
  );
  ensure(
    !source.workCloudSaveIntent ||
      source.workCloudSaveIntent.analysisGeneration !== undefined ||
      source.workCloudSaveIntent.expiresAt <= Date.now(),
    "SOURCE_BUSY",
    "Preserve the existing saved-link request.",
  );
  if (
    source.state === "ready" &&
    source.analysis &&
    !source.selectedAnalysisVersionId &&
    !source.publicImportId
  ) {
    await freezeAnalysisBaseline(ctx, source);
    source = (await ctx.db.get(source._id))!;
  }
  const route = await savedCloudRoute(
    ctx,
    actor,
    (await ctx.db.get(source.organizationId))!,
  );
  const grant = route?.grantId ? await ctx.db.get(route.grantId) : null;
  ensure(
    policy.executor === "gateway" || (route?.available && grant),
    "SETUP_REQUIRED",
    "The current native Assistant is required for automatic subscription analysis.",
  );
  const now = Date.now();
  ensure(
    !source.personalMedia?.runId ||
      ["ready", "failed"].includes(source.personalMedia.stage) ||
      source.personalMedia.runId === explicitReturnedReuse?._id,
    "SOURCE_BUSY",
    "The previous preparation is still unresolved.",
  );
  const reuseRun = policy.reuseEvidenceFromRunId
    ? prior.find((r) => r._id === policy.reuseEvidenceFromRunId)
    : null;
  let reuseEvidence;
  if (policy.reuseEvidenceFromRunId) {
    ensure(
      reuseRun &&
        (reuseRun.state === "ready" ||
          reuseRun._id === explicitReturnedReuse?._id) &&
        reuseRun.evidenceId &&
        reuseRun.sourceId === source._id &&
        reuseRun.generation === source.generation,
      "SOURCE_UNAVAILABLE",
      "Use an explicitly selected successful preparation for this exact source.",
    );
    if (reuseRun.state === "ready") {
      const version = reuseRun.versionId
        ? await ctx.db.get(reuseRun.versionId)
        : null;
      ensure(
        version?.state === "ready" &&
          version.evidenceId === reuseRun.evidenceId,
        "SOURCE_UNAVAILABLE",
        "The completed preparation version changed.",
      );
    }
    reuseEvidence = await preparedEvidenceForSource(
      ctx,
      source,
      reuseRun.evidenceId,
    );
    await verifyRetainedAssets(ctx, source, reuseEvidence);
  }
  const duration =
    policy.executor === "gateway" && reuseEvidence ? 180000 : 900000;
  const id = await ctx.db.insert("mediaPreparations", {
    organizationId: source.organizationId,
    sourceId: source._id,
    actor: actor._id,
    key,
    policyId: policy.id,
    generation: source.generation,
    canonical: privateCloudMediaIdentity(source.canonical).url,
    executor: policy.executor,
    state: reuseEvidence ? "evidence_ready" : "queued",
    createdAt: now,
    updatedAt: now,
    deadline: now + duration,
    maximumApiUsd: policy.maximumApiUsd,
    ...(grant ? { grantId: grant._id, grantVersion: grant.version } : {}),
    ...(reuseEvidence
      ? {
          evidenceId: reuseEvidence._id,
          receipt: {
            reusedPreparation: {
              runId: reuseRun!._id,
              evidenceId: reuseEvidence._id,
              preparationHash: reuseEvidence.extractionPreparationHash,
              at: now,
            },
          },
        }
      : {}),
    stages: [
      { stage: "queued", at: now },
      ...(reuseEvidence ? [{ stage: "evidence_ready", at: now }] : []),
    ],
  });
  await ctx.db.patch(source._id, {
    personalMedia: {
      ...source.personalMedia,
      version: "service-preparation-progress-v1",
      runId: id,
      stage: reuseEvidence ? "evidence_ready" : "queued",
      executor: policy.executor,
      updatedAt: now,
    },
  });
  if (reuseEvidence && policy.executor === "gateway")
    await ctx.scheduler.runAfter(0, internal.preparedMedia.runRetainedGateway, {
      runId: id,
    });
  else if (reuseEvidence)
    await ctx.scheduler.runAfter(
      0,
      internal.preparedAnalysis.queueSubscription,
      { runId: id },
    );
  else
    await ctx.scheduler.runAfter(0, internal.preparedMedia.run, { runId: id });
  await ctx.scheduler.runAfter(duration, internal.preparedAnalysis.expire, {
    runId: id,
  });
  return id;
}

export const begin = mutation({
  args: {
    organizationId: v.id("organizations"),
    url: v.string(),
    key: v.string(),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const owner = await writeAccess(ctx, args.organizationId, ["owner"]);
    const canonical = privateCloudMediaIdentity(args.url).url;
    ensure(
      preparedPolicy(owner.actor.subject, canonical),
      "FORBIDDEN",
      "This prepared-media comparison is not enabled for this owner and source.",
    );
    const sourceId = await captureAuthorized(
      ctx,
      {
        organizationId: args.organizationId,
        url: args.url,
        key: args.key,
        kind: "url",
        title: "Imported video link",
        rightsAttested: true,
      },
      owner,
      true,
      true,
    );
    const source = (await ctx.db.get(sourceId))!;
    const runId = await queuePreparedComparison(
      ctx,
      source,
      owner.actor,
      args.key,
    );
    ensure(runId, "APPROVAL_STALE", "The comparison policy changed.");
    return { sourceId, runId };
  },
});

export const claimRetainedGateway = internalMutation({
  args: { runId: v.id("mediaPreparations") },
  returns: v.boolean(),
  handler: async (ctx, { runId }) => {
    const c = await active(ctx, runId);
    ensure(
      c.run.executor === "gateway" &&
        c.run.evidenceId &&
        c.run.receipt?.reusedPreparation,
      "APPROVAL_STALE",
      "Use this explicitly funded retained-evidence analysis.",
    );
    if (c.run.state !== "evidence_ready") return false;
    const now = Date.now();
    await ctx.db.patch(runId, {
      state: "analyzing",
      updatedAt: now,
      stages: [...c.run.stages, { stage: "analyzing", at: now }],
    });
    await ctx.db.patch(c.source._id, {
      personalMedia: {
        ...c.source.personalMedia,
        stage: "analyzing",
        updatedAt: now,
      },
    });
    return true;
  },
});

export const retainedGatewayInput = internalQuery({
  args: { runId: v.id("mediaPreparations") },
  returns: v.any(),
  handler: async (ctx, { runId }) => {
    const c = await active(ctx, runId);
    ensure(
      c.run.executor === "gateway" &&
        c.run.state === "analyzing" &&
        c.run.evidenceId &&
        c.run.receipt?.reusedPreparation,
      "APPROVAL_STALE",
      "The finite retained-evidence analysis is no longer active.",
    );
    const evidence = await preparedEvidenceForSource(
      ctx,
      c.source,
      c.run.evidenceId,
    );
    await verifyRetainedAssets(ctx, c.source, evidence);
    return {
      sourceId: c.source._id,
      prepared: evidence.prepared,
      frames: evidence.frames,
      maximumApiUsd: c.run.maximumApiUsd,
      contributorAllowed: c.policy.contributorAllowed,
      receipt: c.run.receipt,
    };
  },
});

export const openAiInput = internalQuery({
  args: { runId: v.id("mediaPreparations") },
  returns: v.any(),
  handler: async (ctx, { runId }) => {
    const c = await active(ctx, runId);
    const a = await openAiRunAuthority(c.run, c.actor.subject);
    return {
      model: a.selection.id,
      effort: a.selection.effort,
      maximumNanoUsd: a.quote.maximumNanoUsd,
      grant: {
        id: a.policy.id,
        organizationId: a.policy.organizationId,
        projectId: a.policy.projectId,
        validUntil: a.policy.expiresAt,
        noPaidBillingPlan: true as const,
        allowedModels: a.policy.allowedModels,
      },
    };
  },
});
export const openAiDispatch = internalMutation({
  args: {
    runId: v.id("mediaPreparations"),
    dispatch: v.object({
      requestHash: v.string(),
      inputTokens: v.number(),
      maximumOutputTokens: v.number(),
      model: v.string(),
      effort: v.string(),
      maximumNanoUsd: v.number(),
    }),
  },
  returns: v.null(),
  handler: async (ctx, { runId, dispatch }) => {
    const c = await active(ctx, runId);
    await reserveOpenAiGeneration(ctx, c.run, c.actor.subject, dispatch);
    return null;
  },
});

export const input = internalQuery({
  args: { runId: v.id("mediaPreparations") },
  returns: v.any(),
  handler: async (ctx, { runId }) => {
    const c = await active(ctx, runId);
    ensure(
      !["ready", "failed", "unknown"].includes(c.run.state),
      "APPROVAL_STALE",
      "This preparation is no longer active.",
    );
    return {
      ...c.run,
      url: c.source.url ?? c.source.canonical,
      contributorAllowed: c.policy.contributorAllowed,
    };
  },
});

// A committed claim precedes every external dispatch. Scheduler redelivery never
// repeats paid work, including when the first action loses its response.
export const claim = internalMutation({
  args: { runId: v.id("mediaPreparations") },
  returns: v.boolean(),
  handler: async (ctx, { runId }) => {
    const c = await active(ctx, runId);
    if (c.run.state !== "queued") return false;
    const now = Date.now();
    await ctx.db.patch(runId, {
      state: "starting",
      updatedAt: now,
      stages: [...c.run.stages, { stage: "starting", at: now }],
    });
    await ctx.db.patch(c.source._id, {
      personalMedia: {
        ...c.source.personalMedia,
        stage: "starting",
        updatedAt: now,
      },
    });
    return true;
  },
});

export const providerDispatch = internalMutation({
  args: {
    runId: v.id("mediaPreparations"),
    component: v.union(v.literal("analysis"), v.literal("transcription")),
  },
  returns: v.null(),
  handler: async (ctx, { runId, component }) => {
    const c = await active(ctx, runId);
    ensure(
      c.run.deadline > Date.now() &&
        !["ready", "failed", "unknown"].includes(c.run.state),
      "APPROVAL_STALE",
      "Media authority expired before provider dispatch.",
    );
    const reservationId = c.run.receipt?.admission?.providerReservationId;
    if (reservationId) {
      const reservation = await ctx.db.get(
        reservationId as Id<"providerFundingReservations">,
      );
      ensure(
        reservation &&
          reservation.operationKey === c.run.receipt.admission.reservationKey &&
          reservation.requestHash === c.run.receipt.admission.quoteHash &&
          (component === "analysis"
            ? c.run.executor === "gateway" &&
              !!c.run.evidenceId &&
              !c.run.receipt.admission.quote.openAi
            : !c.run.receipt.reusedPreparation),
        "APPROVAL_STALE",
        "The Gateway dispatch differs from its funded media operation.",
      );
      if (
        !(await readAdminProcessingAllowance(
          ctx,
          c.actor,
          c.run.organizationId,
        ))
      )
        await requirePaidProcessing(ctx, c.actor);
      await markProviderDispatch(ctx, reservationId, component);
    }
    return null;
  },
});

export const progress = internalMutation({
  args: {
    runId: v.id("mediaPreparations"),
    stage: v.string(),
    metadata: v.optional(v.any()),
  },
  returns: v.null(),
  handler: async (ctx, a) => {
    const c = await active(ctx, a.runId);
    ensure(
      c.run.deadline > Date.now() &&
        !["ready", "failed", "unknown"].includes(c.run.state) &&
        preparationStages.includes(a.stage as any),
      "APPROVAL_STALE",
      "This preparation is no longer active.",
    );
    const now = Date.now();
    await ctx.db.patch(a.runId, {
      state: a.stage,
      updatedAt: now,
      stages: [...c.run.stages, { stage: a.stage, at: now }].slice(-24),
      ...(a.metadata ? { metadata: a.metadata } : {}),
    });
    await ctx.db.patch(c.source._id, {
      personalMedia: {
        ...c.source.personalMedia,
        version: "service-preparation-progress-v1",
        runId: a.runId,
        stage: a.stage,
        executor: c.run.executor,
        updatedAt: now,
      },
    });
    if (a.metadata) {
      const metadata = z
        .object({
          title: z.string().max(160).optional(),
          authorName: z.string().max(160).optional(),
          durationSeconds: z.number().positive().max(600).optional(),
        })
        .parse(a.metadata);
      ensure(
        !containsSecret(canonicalJson(metadata)),
        "INVALID_EVIDENCE",
        "Metadata contains sensitive material.",
      );
      await ctx.db.patch(c.source._id, {
        linkPreview: {
          ...c.source.linkPreview,
          ...metadata,
          origin: "extractor",
          state: "ready",
          updatedAt: now,
        },
      });
    }
    return null;
  },
});

export const retain = internalMutation({
  args: {
    runId: v.id("mediaPreparations"),
    prepared: v.any(),
    frames: v.array(
      v.object({
        frameId: v.string(),
        key: v.string(),
        sha256: v.string(),
        size: v.number(),
        timestampMs: v.number(),
        width: v.number(),
        height: v.number(),
      }),
    ),
    receipt: v.any(),
  },
  returns: v.id("analysisEvidence"),
  handler: async (ctx, a) => {
    const c = await active(ctx, a.runId);
    ensure(
      c.run.state === "transcribing" || c.run.state === "preparing",
      "APPROVAL_STALE",
      "Evidence cannot replace a completed preparation.",
    );
    const prepared = await validatePreparedEvidence(a.prepared),
      e = prepared.evidence;
    ensure(
      privateCloudMediaCanonicalMatches(
        c.source.canonical,
        prepared.requestedCanonical,
      ) &&
        a.frames.length === e.frames.length &&
        a.frames.every(
          (f, i) =>
            f.key.startsWith(`${c.run.organizationId}/prepared-`) &&
            !f.key.slice(c.run.organizationId.length + 1).includes("/") &&
            f.frameId === e.frames[i].id &&
            f.sha256 === e.frames[i].sha256 &&
            f.size === e.frames[i].bytes &&
            f.timestampMs === e.frames[i].timestampMs &&
            f.width === e.frames[i].width &&
            f.height === e.frames[i].height,
        ),
      "INVALID_EVIDENCE",
      "Prepared storage references do not match the source evidence.",
    );
    const usage = await ctx.db
      .query("storageUsage")
      .withIndex("by_org", (q) => q.eq("organizationId", c.run.organizationId))
      .unique();
    ensure(
      (usage?.bytes ?? 0) + a.frames.reduce((n, f) => n + f.size, 0) <=
        1000000000,
      "QUOTA_EXCEEDED",
      "Evidence storage exceeds the comparison allowance.",
    );
    const now = Date.now(),
      frames = [];
    for (const f of a.frames) {
      const assetId = await insertAsset(ctx, {
        organizationId: c.run.organizationId,
        sourceId: c.source._id,
        sourceGeneration: c.source.generation,
        key: f.key,
        size: f.size,
        type: "image/jpeg",
        kind: "prepared_frame",
        state: "complete",
        createdAt: now,
        updatedAt: now,
      });
      frames.push({ ...f, assetId });
    }
    const evidenceId = await ctx.db.insert("analysisEvidence", {
      owner: "private",
      organizationId: c.run.organizationId,
      sourceId: c.source._id,
      createdAt: now,
      resultRetention: "until_deleted",
      state: "retained",
      canonical: c.run.canonical,
      evidenceHash: e.evidenceHash,
      revisionHash: e.sourceRevisionHash,
      retainUntil: now + 86400000,
      prepared,
      frames,
      extractionGeneration: c.source.generation,
      extractionPreparationHash: await digest(canonicalJson(prepared)),
    });
    await ctx.db.patch(a.runId, {
      evidenceId,
      receipt: { ...c.run.receipt, ...a.receipt },
      state: "evidence_ready",
      updatedAt: now,
      stages: [...c.run.stages, { stage: "evidence_ready", at: now }],
    });
    const post = e.post;
    const publishedAt =
      post?.version === "social-post-evidence-v1" ? post.publishedAt : null;
    await ctx.db.patch(c.source._id, {
      ...(post?.authorId && post.authorHandle
        ? {
            platformPostKey: `${e.platform}:${post.postId}`,
            creator: {
              key: `${e.platform}:${post.authorId}`,
              handle: post.authorHandle,
              generation: c.source.generation,
              contentKey: await preparedMediaContentKey(post),
            },
            ...(publishedAt ? { publishedAt } : {}),
          }
        : {}),
      personalMedia: {
        ...c.source.personalMedia,
        version: "service-preparation-progress-v1",
        runId: a.runId,
        stage: "evidence_ready",
        executor: c.run.executor,
        evidenceId,
        updatedAt: now,
      },
      linkPreview: {
        ...c.source.linkPreview,
        state: "ready",
        origin: "extractor",
        ...(frames[0] ? { assetId: frames[0].assetId } : {}),
        title: prepared.metadata.title.slice(0, 160),
        authorName: prepared.metadata.authorName,
        durationSeconds: e.durationMs / 1000,
        updatedAt: now,
      },
    });
    if (c.run.executor === "work_cloud")
      await settlePreparedCredits(
        ctx,
        (await ctx.db.get(a.runId))!,
        e.durationMs,
        "ready",
      );
    return evidenceId;
  },
});

export const finishGateway = internalMutation({
  args: { runId: v.id("mediaPreparations"), output: v.any(), receipt: v.any() },
  returns: v.id("analysisVersions"),
  handler: async (ctx, a) => {
    const c = await current(ctx, a.runId);
    if (c.run.state === "ready" && c.run.versionId) {
      const version = (await ctx.db.get(c.run.versionId))!;
      ensure(
        version.outputHash === (await digest(canonicalJson(a.output))),
        "APPROVAL_STALE",
        "Completed outputs are immutable.",
      );
      return version._id;
    }
    ensure(
      gatewayDeadline(c.run) > Date.now() &&
        c.run.executor === "gateway" &&
        c.run.state === "analyzing" &&
        c.run.evidenceId,
      "APPROVAL_STALE",
      "Use the active funded Gateway run.",
    );
    const evidence = (await ctx.db.get(c.run.evidenceId))!;
    const prepared = await validatePreparedEvidence(evidence.prepared);
    const output = validateVersionOutput(a.output, {
      sourceId: c.source._id,
      attemptId: a.runId,
      evidenceHash: evidence.evidenceHash,
      postRevisionHash: evidence.revisionHash,
      evidence: neutralCloudObservations(prepared.evidence),
    });
    const openAi = c.run.receipt?.admission?.quote?.openAi;
    const requestedModel =
      c.run.receipt?.admission?.quote?.model ??
      "meta/muse-spark-1.3-contributor";
    const requestedEffort = c.run.receipt?.admission?.quote?.effort ?? "medium";
    if (openAi)
      ensure(
        c.run.receipt?.analysisDispatch?.authorityId === openAi.authorityId &&
          c.run.receipt.analysisDispatch.model === requestedModel &&
          c.run.receipt.analysisDispatch.effort === requestedEffort &&
          a.receipt?.requestHash ===
            c.run.receipt.analysisDispatch.requestHash &&
          a.receipt?.protocol === "openai-responses-prepared-v1" &&
          a.receipt.provider === "openai" &&
          a.receipt.effort === requestedEffort &&
          a.receipt.serviceTier === "default" &&
          a.receipt.funding?.authorityId === openAi.authorityId &&
          a.receipt.funding?.cashFallbackAllowed === false &&
          canonicalJson(a.receipt) === canonicalJson(c.run.receipt.analysis) &&
          a.receipt.responseSha256 ===
            c.run.receipt.analysis_output?.responseSha256 &&
          Number.isSafeInteger(a.receipt.ceilingNanoUsd) &&
          a.receipt.ceilingNanoUsd >= 0 &&
          a.receipt.ceilingNanoUsd <= openAi.maximumNanoUsd,
        "COST_RECONCILIATION_REQUIRED",
        "The OpenAI result differs from its dispatched authority or retained receipt.",
      );
    ensure(
      a.receipt?.model === requestedModel &&
        Number.isFinite(a.receipt.rateEstimateUsd) &&
        a.receipt.rateEstimateUsd >= 0 &&
        a.receipt.rateEstimateUsd <=
          Math.min(
            c.run.maximumApiUsd,
            c.run.receipt?.gatewayRetry?.maximumApiUsd ?? c.run.maximumApiUsd,
          ),
      "COST_RECONCILIATION_REQUIRED",
      "The Gateway receipt exceeds its funded run.",
    );
    const now = Date.now(),
      number =
        c.source.nextAnalysisVersionNumber ?? (c.source.publicImportId ? 2 : 1);
    ensure(
      number <= versionLimits.maximumVersions,
      "LIMIT_EXCEEDED",
      "Analysis history limit reached.",
    );
    const versionId = await ctx.db.insert("analysisVersions", {
      owner: "private",
      organizationId: c.run.organizationId,
      sourceId: c.source._id,
      createdAt: now,
      resultRetention: "until_deleted",
      evidenceId: evidence._id,
      number,
      state: "ready",
      output,
      outputHash: await digest(canonicalJson(output)),
      summary: output.summary,
      insightCount: output.insights.length,
      retainUntil: evidence.retainUntil,
      recipeHash: await digest(
        canonicalJson({
          protocol: openAi
            ? "openai-responses-prepared-v1"
            : "gateway-analysis-v1",
          model: a.receipt.model,
          effort: requestedEffort,
          structuredOutputMode: openAi
            ? "openai-responses-counted-exact-citations-v1"
            : "gateway-meta-trusted-binding-exact-citations-v2",
          instructions: preparedAnalysisInstructions,
          outputSchema: z.toJSONSchema(analysisVersionOutput),
        }),
      ),
      requestedModel: a.receipt.model,
      requestedEffort,
      reportedModel: a.receipt.model,
      ...(openAi
        ? typeof a.receipt.reportedEffort === "string"
          ? { reportedEffort: a.receipt.reportedEffort }
          : {}
        : { reportedEffort: requestedEffort }),
      provenance: "managed_api_reported",
      evaluation: "review_required",
    });
    await ctx.db.patch(a.runId, {
      state: "ready",
      versionId,
      updatedAt: now,
      receipt: {
        ...c.run.receipt,
        analysis: a.receipt,
        ...(c.run.receipt?.gatewayRetry
          ? {
              gatewayRetry: {
                ...c.run.receipt.gatewayRetry,
                state: "completed",
              },
            }
          : {}),
      },
      stages: [...c.run.stages, { stage: "ready", at: now }],
    });
    const select =
      !c.source.selectedAnalysisVersionId &&
      !c.source.analysis &&
      !c.source.publicImportId;
    const headline = usablePostHeadline(output.postTitle);
    await ctx.db.patch(c.source._id, {
      nextAnalysisVersionNumber: number + 1,
      ...(select
        ? {
            state: "ready" as const,
            updatedAt: now,
            coverage: prepared.evidence.segments.length
              ? ("full_sampled" as const)
              : ("visual_only" as const),
            selectedAnalysisVersionId: versionId,
            analysisSelectionRevision: 0,
            selectedAnalysisSummary: output.summary,
            ...(headline && {
              postHeadline: { text: headline, generation: c.source.generation, analysisVersionId: versionId },
            }),
            selectedAnalysisInsightCount: output.insights.length,
            selectedAnalysisMainPoints: output.insights
              .slice(0, 3)
              .map((i) => i.title),
          }
        : {}),
      personalMedia: {
        ...c.source.personalMedia,
        version: "service-preparation-progress-v1",
        runId: a.runId,
        stage: "ready",
        executor: c.run.executor,
        evidenceId: evidence._id,
        versionId,
        updatedAt: now,
      },
    });
    await settlePreparedCredits(
      ctx,
      (await ctx.db.get(a.runId))!,
      prepared.evidence.durationMs,
      "ready",
    );
    if (c.run.receipt?.admission && c.source.catalogPolicy) {
      await ctx.db.patch(c.source._id, {
        catalogStatus: { state: "pending", versionId, updatedAt: now },
      });
      await ctx.scheduler.runAfter(
        0,
        internal.cloudCatalogActions.publishCompleted,
        {
          sourceId: c.source._id,
          actorId: c.actor._id,
          generation: c.source.generation,
          versionId,
        },
      );
    }
    await enqueueCreatorMatching(ctx, c.source._id);
    return versionId;
  },
});

export const queueSubscription = internalMutation({
  args: { runId: v.id("mediaPreparations") },
  returns: v.id("analysisAttempts"),
  handler: async (ctx, { runId }) => {
    const c = await active(ctx, runId);
    if (c.run.attemptId) return c.run.attemptId;
    ensure(
      c.run.executor === "work_cloud" &&
        c.run.state === "evidence_ready" &&
        c.run.evidenceId &&
        c.run.grantId,
      "APPROVAL_STALE",
      "Use the prepared subscription request.",
    );
    const grant = await ctx.db.get(c.run.grantId);
    ensure(
      grant &&
        grant.version === c.run.grantVersion &&
        (await savedCloudGrantCurrent(ctx, c.actor, c.org, grant)),
      "APPROVAL_STALE",
      "The native Assistant grant changed.",
    );
    await admitCloudMediaJob(ctx, c.actor, { configuredOnly: true });
    const evidence = (await ctx.db.get(c.run.evidenceId))!,
      now = Date.now(),
      number =
        c.source.nextAnalysisVersionNumber ?? (c.source.publicImportId ? 2 : 1);
    ensure(
      !c.source.pendingAnalysisAttemptId &&
        number <= versionLimits.maximumVersions,
      "SOURCE_BUSY",
      "Preserve the current analysis attempt.",
    );
    const config = grant.cloudSaveDefaults!;
    const recipeHash = await digest(
      canonicalJson({
        protocol: "work-cloud-retained-analysis-v1",
        instructions: retainedAnalysisInstructions,
        outputSchema: z.toJSONSchema(analysisVersionOutput),
      }),
    );
    const attemptId = await ctx.db.insert("analysisAttempts", {
      organizationId: c.run.organizationId,
      sourceId: c.source._id,
      actor: c.actor._id,
      key: `prepared-${runId}`,
      createdAt: now,
      updatedAt: now,
      evidenceId: evidence._id,
      sourceGeneration: c.source.generation,
      canonical: c.run.canonical,
      inputHash: await digest(
        canonicalJson({ runId, evidenceHash: evidence.evidenceHash }),
      ),
      recipeHash,
      variantKey: await digest(
        `${evidence.evidenceHash}:${config.model}:${config.effort}`,
      ),
      number,
      expectedSelectionRevision: c.source.analysisSelectionRevision ?? 0,
      model: config.model,
      effort: config.effort,
      grantId: grant._id,
      grantVersion: grant.version,
      clientId: grant.clientId,
      state: "queued",
      expiresAt: now + 900000,
      leaseUntil: 0,
      deadline: 0,
      viewedFrameIds: [],
    });
    await reserve(ctx, c.run.organizationId, `analysisVersion:${attemptId}`, 0);
    await ctx.db.patch(c.source._id, {
      pendingAnalysisAttemptId: attemptId,
      pendingAnalysisAttemptState: "queued",
      nextAnalysisVersionNumber: number + 1,
      personalMedia: {
        ...c.source.personalMedia,
        version: "service-preparation-progress-v1",
        runId,
        stage: "waiting_for_assistant",
        executor: "work_cloud",
        evidenceId: evidence._id,
        updatedAt: now,
      },
    });
    ensure(
      (await notifyVersionWaiting(
        ctx,
        (await ctx.db.get(c.source._id))!,
        (await ctx.db.get(attemptId))!,
      )) > 0,
      "SETUP_REQUIRED",
      "No current native waiting-event subscription accepted this prepared request.",
    );
    await ctx.db.patch(runId, {
      state: "waiting_for_assistant",
      attemptId,
      updatedAt: now,
      stages: [...c.run.stages, { stage: "waiting_for_assistant", at: now }],
    });
    await ctx.scheduler.runAfter(900000, internal.analysisVersions.expire, {
      attemptId,
    });
    return attemptId;
  },
});

export const recordReceipt = internalMutation({
  args: {
    runId: v.id("mediaPreparations"),
    assetId: v.optional(v.string()),
    kind: v.union(
      v.literal("preparation"),
      v.literal("preparation_failure"),
      v.literal("asr"),
      v.literal("asr_output"),
      v.literal("analysis"),
      v.literal("analysis_rejection"),
      v.literal("analysis_retry_rejection"),
      v.literal("analysis_output"),
      v.literal("analysis_validation"),
    ),
    receipt: v.any(),
  },
  returns: v.null(),
  handler: async (ctx, { runId, kind, receipt, assetId }) => {
    const c = await current(ctx, runId);
    ensure(
      !assetId ||
        (["x", "instagram", "tiktok"].includes(
          privateCloudMediaIdentity(c.run.canonical).platform,
        ) &&
          c.run.state === "transcribing" &&
          /^asset-(?:[1-9]|[12][0-9]|3[0-5])$/.test(assetId) &&
          ["asr", "asr_output"].includes(kind)),
      "INVALID_INPUT",
      "Use an exact post audio attachment receipt.",
    );
    const receiptKey = assetId ? `${kind}_${assetId}` : kind;
    // This private, source-scoped response survives validation failure. Strip
    // transport/provider metadata before retaining transcript content.
    const value =
      kind === "asr_output" ? apiTranscriptResponse.parse(receipt) : receipt;
    const text = canonicalJson(value);
    ensure(
      receipt &&
        typeof receipt === "object" &&
        new TextEncoder().encode(text).byteLength <=
          (["asr_output", "analysis_output"].includes(kind) ? 500000 : 10000) &&
        !containsSecret(text),
      "INVALID_EVIDENCE",
      "Use a bounded sanitized provider receipt.",
    );
    if (c.run.receipt?.[receiptKey])
      ensure(
        canonicalJson(c.run.receipt[receiptKey]) === text,
        "APPROVAL_STALE",
        "A received provider receipt is immutable.",
      );
    const next = { ...c.run.receipt, [receiptKey]: value };
    if (assetId)
      ensure(
        new TextEncoder().encode(canonicalJson(next)).byteLength <= 750000,
        "INVALID_EVIDENCE",
        "Attachment transcription receipts exceed the bounded run record.",
      );
    await ctx.db.patch(runId, { receipt: next });
    return null;
  },
});

function knownReturnedPreparationFailure(
  run: Doc<"mediaPreparations">,
  code?: string,
) {
  const receipt = run.receipt;
  const returned = (value: any) =>
    value?.model === "microsoft/mai-transcribe-2" &&
    value.provider === "azure" &&
    Number.isSafeInteger(value.startedAt) &&
    Number.isSafeInteger(value.completedAt) &&
    value.completedAt >= value.startedAt &&
    value.startedAt >= run.createdAt &&
    value.completedAt <= Date.now();
  const parts = Object.keys(receipt ?? {}).filter((key) =>
    /^asr_asset-(?:[1-9]|[12][0-9]|3[0-5])$/.test(key),
  );
  const returnedPostParts =
    ["x", "instagram", "tiktok"].includes(
      privateCloudMediaIdentity(run.canonical).platform,
    ) &&
    parts.length > 0 &&
    parts.every(
      (key) =>
        returned(receipt[key]) && !!receipt[key.replace("asr_", "asr_output_")],
    );
  return (
    (run.executor === "gateway" || !!receipt?.admission) &&
    run.state === "transcribing" &&
    ["INVALID_EVIDENCE", "PREPARED_IMAGE_STORAGE_MISMATCH"].includes(
      code ?? "",
    ) &&
    receipt?.preparation?.stopAcknowledged === true &&
    (returned(receipt.asr) || returnedPostParts) &&
    !receipt.analysis &&
    !run.versionId &&
    !run.attemptId
  );
}

export const fail = internalMutation({
  args: { runId: v.id("mediaPreparations"), code: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { runId, code }) => {
    const c = await current(ctx, runId);
    if (!["ready", "failed", "unknown"].includes(c.run.state)) {
      const safeCode =
        code && /^[A-Z_]{3,60}$/.test(code)
          ? code
          : "PREPARATION_OUTCOME_UNCONFIRMED";
      // Returned, rejected ASR is a known failed preparation, not a still-running
      // analysis. Its financial hold/receipt remains until actual reconciliation.
      const report = c.run.receipt?.preparation_failure;
      const stoppedPreparation =
        c.run.receipt?.admission &&
        (c.run.state === "queued" ||
          report?.stopAcknowledged === true ||
          (c.run.state === "starting" &&
            report?.phase === "tool_setup" &&
            report.sandboxCreationSkipped === true)) &&
        !c.run.evidenceId &&
        !c.run.attemptId &&
        !c.run.receipt.analysis &&
        !c.run.receipt.asr;
      // OpenAI generation must acquire its durable dispatch marker first. A
      // retained-evidence run without that marker cannot have sent a generation;
      // do not leave user credits held after a count/storage/configuration error.
      const undispatchedRetainedOpenAi =
        c.run.receipt?.admission?.quote?.openAi &&
        c.run.receipt.reusedPreparation &&
        c.run.state === "analyzing" &&
        !c.run.receipt.analysisDispatch &&
        !c.run.receipt.analysis &&
        !c.run.attemptId;
      const state =
        stoppedPreparation ||
        undispatchedRetainedOpenAi ||
        knownReturnedPreparationFailure(c.run, safeCode)
          ? "failed"
          : c.run.receipt?.admission &&
              (c.run.receipt.analysis_output ||
                c.run.receipt.analysis_rejection)
            ? "failed"
            : "unknown";
      await ctx.db.patch(runId, {
        state,
        updatedAt: Date.now(),
        receipt: {
          ...c.run.receipt,
          failure: { code: safeCode, stage: c.run.state, at: Date.now() },
        },
      });
      const issue = preparationIssue(report?.issue ?? report?.failure?.issue);
      await ctx.db.patch(c.source._id, {
        personalMedia: {
          ...c.source.personalMedia,
          version: "service-preparation-progress-v1",
          runId,
          stage: state,
          executor: c.run.executor,
          updatedAt: Date.now(),
          ...(issue ? { issue } : {}),
        },
      });
      if (state === "failed")
        await settlePreparedCredits(
          ctx,
          (await ctx.db.get(runId))!,
          1,
          "returned_failure",
        );
    }
    return null;
  },
});

export const stoppedXSetupInput = internalQuery({
  args: { runId: v.id("mediaPreparations") },
  returns: v.object({ sandboxId: v.string() }),
  handler: async (ctx, { runId }) => {
    const c = await current(ctx, runId);
    const failure = c.run.receipt?.preparation_failure;
    ensure(
      c.run.state === "unknown" &&
        privateCloudMediaIdentity(c.run.canonical).platform === "x" &&
        c.run.receipt?.failure?.stage === "starting" &&
        c.run.receipt.failure.code === "SOURCE_UNAVAILABLE" &&
        failure?.phase === "setup" &&
        /^vercel:[A-Za-z0-9_-]{1,100}$/.test(failure.sandboxId) &&
        !c.run.evidenceId &&
        !c.run.attemptId &&
        !c.run.versionId,
      "COST_RECONCILIATION_REQUIRED",
      "Select the exact unresolved X setup failure.",
    );
    return { sandboxId: failure.sandboxId };
  },
});

export const reconcileReturnedFailure = internalMutation({
  args: {
    runId: v.id("mediaPreparations"),
    setupStopProof: v.optional(
      v.object({
        sandboxId: v.string(),
        observedAt: v.number(),
        providerMissing: v.literal(true),
      }),
    ),
  },
  returns: v.boolean(),
  handler: async (ctx, { runId, setupStopProof }) => {
    const c = await current(ctx, runId),
      failure = c.run.receipt?.failure;
    if (c.run.state === "failed") return true;
    const stoppedSetup =
      !!setupStopProof &&
      privateCloudMediaIdentity(c.run.canonical).platform === "x" &&
      failure?.stage === "starting" &&
      failure.code === "SOURCE_UNAVAILABLE" &&
      c.run.receipt.preparation_failure?.phase === "setup" &&
      setupStopProof.sandboxId ===
        c.run.receipt.preparation_failure.sandboxId &&
      /^vercel:[A-Za-z0-9_-]{1,100}$/.test(setupStopProof.sandboxId) &&
      Number.isSafeInteger(setupStopProof.observedAt) &&
      setupStopProof.observedAt <= Date.now() &&
      setupStopProof.observedAt > Date.now() - 60000;
    const providerId = c.run.receipt?.admission?.providerReservationId
      ? ctx.db.normalizeId(
          "providerFundingReservations",
          c.run.receipt.admission.providerReservationId,
        )
      : null;
    const provider = providerId ? await ctx.db.get(providerId) : null;
    // Both Gateway POSTs await a durable providerDispatch mutation first. An
    // empty exact reservation proves neither request left this action. This
    // does not reconcile a dispatched request, ASR receipt or old unknown hold.
    const neverDispatched =
      !!provider &&
      ["reserved", "unknown"].includes(provider.state) &&
      provider.dispatches.length === 0 &&
      provider.operationKey === c.run.receipt.admission.reservationKey &&
      provider.requestHash === c.run.receipt.admission.quoteHash &&
      (c.run.receipt.preparation?.stopAcknowledged === true || stoppedSetup) &&
      !c.run.receipt.reusedPreparation &&
      !c.run.evidenceId &&
      !c.run.attemptId &&
      !c.run.receipt.asr &&
      !c.run.receipt.asr_output &&
      !Object.keys(c.run.receipt).some((key) =>
        /^asr(?:_output)?_asset-/.test(key),
      ) &&
      !c.run.receipt.analysis &&
      !c.run.receipt.analysis_output &&
      !c.run.versionId;
    ensure(
      c.run.state === "unknown" &&
        (failure?.stage === "transcribing" || stoppedSetup) &&
        (neverDispatched ||
          knownReturnedPreparationFailure(
            { ...c.run, state: failure.stage },
            failure.code,
          )),
      "COST_RECONCILIATION_REQUIRED",
      "Only a stopped, returned preparation with verified dispatch evidence can be reconciled here.",
    );
    await ctx.db.patch(runId, { state: "failed", updatedAt: Date.now() });
    if (c.source.personalMedia?.runId === runId)
      await ctx.db.patch(c.source._id, {
        personalMedia: {
          ...c.source.personalMedia,
          stage: "failed",
          updatedAt: Date.now(),
        },
      });
    if (neverDispatched) {
      await ctx.db.patch(runId, {
        receipt: {
          ...c.run.receipt,
          reconciliation: {
            proof: stoppedSetup
              ? "x_setup_failed_and_provider_confirmed_deleted_before_dispatch"
              : "stopped_before_gateway_dispatch",
            ...(stoppedSetup ? { setupStopProof } : {}),
            providerReservationId: provider!._id,
            at: Date.now(),
          },
        },
      });
      await settlePreparedCredits(
        ctx,
        (await ctx.db.get(runId))!,
        1,
        "never_started",
      );
    } else {
      await settlePreparedCredits(
        ctx,
        (await ctx.db.get(runId))!,
        1,
        "returned_failure",
      );
    }
    return true;
  },
});

async function retryGatewayContext(
  ctx: QueryCtx,
  runId: Id<"mediaPreparations">,
  key: string,
  claimed = false,
) {
  const c = await current(ctx, runId),
    policy = preparedPolicy(c.actor.subject, c.run.canonical);
  ensure(
    /^[A-Za-z0-9_-]{8,64}$/.test(key) &&
      policy?.id === c.run.policyId &&
      policy.executor === "gateway" &&
      policy.maximumApiUsd >= 0.03 &&
      c.run.executor === "gateway" &&
      c.run.evidenceId &&
      !c.source.pendingAnalysisAttemptId &&
      c.source.personalMedia?.runId === runId,
    "APPROVAL_STALE",
    "Use this owner's active, explicitly funded retained-evidence Gateway request.",
  );
  const retry = c.run.receipt?.gatewayRetry;
  if (retry?.key === key) {
    if (!claimed) return { ...c, existing: true as const };
    ensure(
      retry.state === "claimed" &&
        c.run.state === "analyzing" &&
        gatewayDeadline(c.run) > Date.now(),
      "APPROVAL_STALE",
      "The finite retained-analysis retry is no longer active.",
    );
  } else {
    ensure(
      !claimed &&
        c.run.state === "unknown" &&
        c.run.receipt?.failure?.stage === "analyzing" &&
        c.run.receipt.failure.code === "PROVIDER_ERROR" &&
        !c.run.receipt.analysis &&
        !c.run.versionId &&
        (!retry ||
          (!c.run.receipt.gatewayRetryHistory?.length &&
            c.run.receipt.analysis_rejection?.httpStatus === 400)),
      "COST_RECONCILIATION_REQUIRED",
      "Only a confirmed rejected analysis request can use this retry.",
    );
  }
  const evidence = await preparedEvidenceForSource(
    ctx,
    c.source,
    c.run.evidenceId!,
  );
  await verifyRetainedAssets(ctx, c.source, evidence);
  return { ...c, existing: false as const, evidence, policy };
}

export const gatewayRetryInput = internalQuery({
  args: {
    runId: v.id("mediaPreparations"),
    key: v.string(),
    claimed: v.optional(v.boolean()),
  },
  returns: v.any(),
  handler: async (ctx, a) => {
    const c = await retryGatewayContext(ctx, a.runId, a.key, a.claimed);
    return c.existing
      ? { existing: true as const }
      : {
          existing: false as const,
          sourceId: c.source._id,
          organizationId: c.run.organizationId,
          prepared: c.evidence.prepared,
          frames: c.evidence.frames,
          maximumApiUsd: c.run.receipt?.gatewayRetry?.maximumApiUsd ?? 0.03,
          retryOrdinal: c.run.receipt?.gatewayRetry?.ordinal ?? 1,
          contributorAllowed: c.policy.contributorAllowed,
          providerReservationId:
            c.run.receipt?.admission?.providerReservationId ?? null,
        };
  },
});

export const claimGatewayRetry = internalMutation({
  args: {
    runId: v.id("mediaPreparations"),
    key: v.string(),
    generation: v.any(),
    maximumApiUsd: v.optional(v.union(v.literal(0.02), v.literal(0.03))),
  },
  returns: v.boolean(),
  handler: async (ctx, a) => {
    const c = await retryGatewayContext(ctx, a.runId, a.key);
    if (c.existing) return false;
    const generation = rejectedGeneration.parse(a.generation),
      at = Date.parse(generation.created_at);
    const previous = c.run.receipt?.gatewayRetry,
      maximumApiUsd = a.maximumApiUsd ?? 0.03;
    ensure(
      !previous ||
        (maximumApiUsd === 0.02 &&
          c.run.receipt.gatewayRejection?.id !== generation.id),
      "APPROVAL_STALE",
      "Only one separately funded second schema correction is allowed.",
    );
    ensure(
      !c.run.receipt.analysis_rejection?.generationId ||
        c.run.receipt.analysis_rejection.generationId === generation.id,
      "COST_RECONCILIATION_REQUIRED",
      "The retained rejection identifies another generation.",
    );
    const stage = [...c.run.stages]
      .reverse()
      .find((s) => s.stage === "analyzing");
    ensure(
      stage &&
        Number.isFinite(at) &&
        at >= stage.at - 2000 &&
        at <= c.run.receipt.failure.at + 2000,
      "COST_RECONCILIATION_REQUIRED",
      "The operator-observed rejected generation does not match this run's request window.",
    );
    const now = Date.now(),
      deadline = Math.min(now + 180000, c.policy.expiresAt);
    ensure(
      deadline > now,
      "APPROVAL_STALE",
      "The explicit retry policy expired.",
    );
    await ctx.db.patch(a.runId, {
      state: "analyzing",
      updatedAt: now,
      receipt: {
        ...c.run.receipt,
        gatewayRejection: {
          ...generation,
          binding: "operator_observed_gateway_generation",
          verifiedAt: now,
        },
        originalGatewayFailure:
          c.run.receipt.originalGatewayFailure ?? c.run.receipt.failure,
        ...(previous
          ? {
              gatewayRetryHistory: [
                {
                  ...previous,
                  rejection: c.run.receipt.analysis_rejection,
                  gatewayRejection: c.run.receipt.gatewayRejection,
                  failure: c.run.receipt.failure,
                },
              ],
            }
          : {}),
        gatewayRetry: {
          key: a.key,
          evidenceId: c.run.evidenceId,
          maximumApiUsd,
          ordinal: previous ? 2 : 1,
          claimedAt: now,
          deadline,
          state: "claimed",
        },
      },
      stages: [...c.run.stages, { stage: "analyzing", at: now }].slice(-24),
    });
    await ctx.db.patch(c.source._id, {
      personalMedia: {
        ...c.source.personalMedia,
        stage: "analyzing",
        updatedAt: now,
      },
    });
    await ctx.scheduler.runAfter(
      deadline - now,
      internal.preparedAnalysis.expire,
      { runId: a.runId },
    );
    return true;
  },
});

export const expire = internalMutation({
  args: { runId: v.id("mediaPreparations") },
  returns: v.null(),
  handler: async (ctx, { runId }) => {
    const run = await ctx.db.get(runId);
    if (run?.executor === "work_cloud" && run.attemptId) {
      // Once evidence is handed off, the exact analysis attempt owns expiry.
      // An older preparation timer may already have marked an unclaimed run unknown.
      if (run.state === "unknown") {
        const attempt = await ctx.db.get(run.attemptId);
        if (
          attempt?.state === "cancelled" &&
          attempt.diagnostic === "unclaimed_request_expired"
        )
          await stopPreparedAttempt(ctx, attempt, "failed");
      }
      return null;
    }
    if (
      !run ||
      gatewayDeadline(run) > Date.now() ||
      ["ready", "failed", "unknown"].includes(run.state)
    )
      return null;
    const now = Date.now(),
      stage = ["queued", "evidence_ready"].includes(run.state)
        ? "failed"
        : "unknown";
    await ctx.db.patch(runId, {
      state: stage,
      updatedAt: now,
      stages: [...run.stages, { stage, at: now }],
    });
    if (stage === "failed")
      await settlePreparedCredits(
        ctx,
        (await ctx.db.get(runId))!,
        1,
        run.state === "queued" ? "never_started" : "returned_failure",
      );
    const source = await ctx.db.get(run.sourceId);
    if (
      source &&
      source.state !== "deleted" &&
      source.personalMedia?.runId === runId
    )
      await ctx.db.patch(source._id, {
        personalMedia: { ...source.personalMedia, stage, updatedAt: now },
      });
    return null;
  },
});

export const status = query({
  args: { runId: v.id("mediaPreparations") },
  returns: v.any(),
  handler: async (ctx, { runId }) => {
    const c = await current(ctx, runId);
    await access(ctx, c.run.organizationId);
    return {
      id: runId,
      sourceId: c.source._id,
      executor: c.run.executor,
      state: c.run.state,
      stages: c.run.stages,
      evidenceId: c.run.evidenceId ?? null,
      versionId: c.run.versionId ?? null,
      attemptId: c.run.attemptId ?? null,
      receipt: c.run.receipt ?? null,
    };
  },
});

export const live = query({
  args: { sourceId: v.id("sources") },
  returns: v.any(),
  handler: async (ctx, { sourceId }) => {
    const source = await ctx.db.get(sourceId);
    if (!source || source.state === "deleted") return null;
    await access(ctx, source.organizationId);
    ensure(
      (source.sourceRetentionUntil ?? Infinity) > Date.now(),
      "SOURCE_UNAVAILABLE",
      "Source retention ended.",
    );
    return liveMetadata(source);
  },
});

function liveMetadata(source: Doc<"sources">) {
  // A metadata subscription never transports a transcript, analysis or project.
  return {
    _id: source._id,
    title: postDisplayTitle(source),
    thumbnailAssetIds: postThumbnailCandidates(source),
    state: source.state,
    generation: source.generation,
    updatedAt: source.updatedAt,
    linkPreview: source.linkPreview ?? null,
    personalMedia:
      source.personalMedia?.version === "service-preparation-progress-v1"
        ? {
            version: source.personalMedia.version,
            runId: source.personalMedia.runId,
            stage: source.personalMedia.stage,
            executor: source.personalMedia.executor,
            updatedAt: source.personalMedia.updatedAt,
            versionId: source.personalMedia.versionId ?? null,
            issue: preparationIssue(source.personalMedia.issue) ?? null,
          }
        : null,
    pendingAnalysisAttemptId: source.pendingAnalysisAttemptId ?? null,
    pendingAnalysisAttemptState: source.pendingAnalysisAttemptState ?? null,
    selectedAnalysisVersionId: source.selectedAnalysisVersionId ?? null,
    analysisSelectionRevision: source.analysisSelectionRevision ?? 0,
  };
}

const liveManyArgs = {
  organizationId: v.id("organizations"),
  sourceIds: v.array(v.id("sources")),
  withEngagement: v.optional(v.boolean()),
};
async function liveManyData(
  ctx: QueryCtx,
  {
    organizationId,
    sourceIds,
    withEngagement,
  }: {
    organizationId: Id<"organizations">;
    sourceIds: Id<"sources">[];
    withEngagement?: boolean;
  },
) {
  ensure(
    sourceIds.length <= (withEngagement ? 3 : 20) &&
      new Set(sourceIds).size === sourceIds.length,
    "INVALID_INPUT",
    "Subscribe to one visible metadata page.",
  );
  const { actor } = await access(ctx, organizationId);
  const sources = await Promise.all(
    sourceIds.map((sourceId) => ctx.db.get(sourceId)),
  );
  const metadata = await Promise.all(
    sources
      .filter(
        (s): s is Doc<"sources"> =>
          !!s &&
          s.organizationId === organizationId &&
          s.state !== "deleted" &&
          (s.sourceRetentionUntil ?? Infinity) > Date.now(),
      )
      .map(async (source) => {
        let engagement = null;
        if (withEngagement && engagementEnabled() && source.state === "ready") {
          try {
            engagement = await readPostEngagement(ctx, source, actor._id);
          } catch (error) {
            if (!(error instanceof PolicyError)) throw error;
          }
        }
        return {
          ...liveMetadata(source),
          ...(withEngagement ? { engagement } : {}),
        };
      }),
  );
  return { metadata, actorId: actor._id };
}
export const liveMany = query({
  args: liveManyArgs,
  returns: v.any(),
  handler: async (ctx, args) => (await liveManyData(ctx, args)).metadata,
});
export const feedLive = query({
  args: liveManyArgs,
  returns: v.any(),
  handler: async (ctx, args) => {
    ensure(
      args.sourceIds.length <= 3,
      "INVALID_INPUT",
      "Subscribe to at most three feed posts.",
    );
    const { metadata, actorId } = await liveManyData(ctx, args);
    const { organizationId } = args;
    const recent = await ctx.db
      .query("dashboardCards")
      .withIndex("by_org_kind_state", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("kind", "source")
          .eq("state", "ready"),
      )
      .order("desc")
      .take(20);
    return {
      sources: metadata,
      readerId: actorId,
      recentReady: recent
        .filter(
          (row) =>
            row.sourceId &&
            row.rightsAttested &&
            (row.sourceRetentionUntil ?? Infinity) > Date.now(),
        )
        .map((row) => ({
          id: row.sourceId!,
          generation: row.generation ?? 0,
          createdAt: row.createdAt,
        })),
    };
  },
});
