import workflowTest from "@convex-dev/workflow/test";
import rateLimiterTest from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, expect, it, vi } from "vitest";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";

const modules = import.meta.glob("../convex/**/*.ts");

afterEach(() => {
  vi.unstubAllEnvs();
});

async function createTestWorkspace(subject: string) {
  const t = convexTest(schema, modules);
  rateLimiterTest.register(t);
  workflowTest.register(t);
  await t.mutation(internal.accounts.syncUser, {
    subject,
    email: `${subject}@example.test`,
    name: "Workspace Owner",
  });
  const owner = t.withIdentity({ subject });
  const orgId = await owner.mutation(api.organizations.create, {
    name: "Owner Library",
  });
  return { t, owner, orgId };
}

it("blocks regular users and workspace owners from deleting posts while allowing admin deletion", async () => {
  vi.stubEnv(
    "PERSONAL_ALPHA_SUBJECTS_JSON",
    JSON.stringify(["user_admin_operator_000000000001"]),
  );
  const { t, owner, orgId } = await createTestWorkspace(
    "user_regular_owner_0000000000001",
  );
  const sourceId = await owner.mutation(api.product.capture, {
    organizationId: orgId,
    key: "admin-delete-post-test-1",
    kind: "text",
    rightsAttested: true,
    title: "Saved post",
    text: "Important insight text.",
  });

  // Regular workspace owners cannot delete posts.
  await expect(
    owner.mutation(api.product.deleteSource, { id: sourceId }),
  ).rejects.toThrow("Posts cannot be deleted by users.");

  const stillThere = await t.run(async (ctx) => ctx.db.get(sourceId));
  expect(stillThere?.state).not.toBe("deleted");

  // Admins can delete posts explicitly via internal adminDeleteSource.
  const result = await t.mutation(internal.product.adminDeleteSource, {
    id: sourceId,
    reason: "Admin moderation test",
  });
  expect(result).toEqual({ deleted: true, organizationId: orgId });

  const after = await t.run(async (ctx) => ctx.db.get(sourceId));
  expect(after?.state).toBe("deleted");
});

it("allows admins to delete an individual analysis version and falls back safely", async () => {
  const { t, owner, orgId } = await createTestWorkspace(
    "user_version_owner_0000000000001",
  );
  const sourceId = await owner.mutation(api.product.capture, {
    organizationId: orgId,
    key: "admin-delete-version-test-1",
    kind: "text",
    rightsAttested: true,
    title: "Versioned post",
    text: "Transcript body.",
  });

  const { v1Id, v2Id } = await t.run(async (ctx) => {
    const now = Date.now();
    const evidenceId = await ctx.db.insert("analysisEvidence", {
      owner: "private",
      organizationId: orgId,
      sourceId,
      createdAt: now,
      state: "retained",
      canonical: "text:1",
      evidenceHash: "h1",
      revisionHash: "r1",
      retainUntil: now + 86400000,
      prepared: {},
      frames: [],
      extractionGeneration: 1,
      extractionPreparationHash: "p1",
    });
    const output1 = {
      summary: "Version 1 summary",
      insights: [
        { id: "i1", title: "First insight", claim: "Claim 1", evidence: [] },
      ],
    };
    const output2 = {
      summary: "Version 2 summary",
      insights: [
        { id: "i2", title: "Second insight", claim: "Claim 2", evidence: [] },
      ],
    };
    const v1Id = await ctx.db.insert("analysisVersions", {
      owner: "private",
      organizationId: orgId,
      sourceId,
      createdAt: now,
      evidenceId,
      number: 1,
      state: "ready",
      output: output1,
      outputHash: "oh1",
      retainUntil: now + 86400000,
      summary: output1.summary,
      insightCount: 1,
      provenance: "managed_api_reported",
      evaluation: "review_required",
    });
    const v2Id = await ctx.db.insert("analysisVersions", {
      owner: "private",
      organizationId: orgId,
      sourceId,
      createdAt: now + 1000,
      evidenceId,
      number: 2,
      state: "ready",
      output: output2,
      outputHash: "oh2",
      retainUntil: now + 86400000,
      summary: output2.summary,
      insightCount: 1,
      provenance: "managed_api_reported",
      evaluation: "review_required",
    });
    await ctx.db.patch(sourceId, {
      selectedAnalysisVersionId: v2Id,
      selectedAnalysisSummary: output2.summary,
      selectedAnalysisInsightCount: 1,
      analysisSelectionRevision: 2,
    });
    return { v1Id, v2Id };
  });

  const removed = await t.mutation(
    internal.analysisVersions.adminDeleteAnalysisVersion,
    { versionId: v2Id, reason: "Admin version removal" },
  );
  expect(removed).toEqual({ deleted: true, sourceId });

  const [v2After, sourceAfter] = await t.run(async (ctx) => [
    await ctx.db.get(v2Id),
    await ctx.db.get(sourceId),
  ]);
  expect(v2After?.state).toBe("removed");
  expect(v2After?.output).toBeUndefined();
  expect(sourceAfter?.selectedAnalysisVersionId).toBe(v1Id);
  expect(sourceAfter?.selectedAnalysisSummary).toBe("Version 1 summary");
});
