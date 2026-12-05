import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";

export async function expiredUnclaimedPreparedAttempt(
  ctx: QueryCtx,
  run: Doc<"mediaPreparations">,
) {
  if (
    run.executor !== "work_cloud" ||
    run.state !== "unknown" ||
    !run.attemptId
  )
    return null;
  const attempt = await ctx.db.get(run.attemptId);
  return attempt?.sourceId === run.sourceId &&
    attempt.organizationId === run.organizationId &&
    attempt.sourceGeneration === run.generation &&
    !attempt.basedOnVersionId &&
    !attempt.taskId &&
    !attempt.resultVersionId &&
    attempt.expiresAt <= Date.now() &&
    attempt.state === "cancelled" &&
    attempt.diagnostic === "unclaimed_request_expired"
    ? attempt
    : null;
}

export async function preparedRunCanRetry(
  ctx: QueryCtx,
  run: Doc<"mediaPreparations">,
) {
  return (
    run.receipt?.billing?.state === "settled" &&
    (run.state === "failed" ||
      !!(await expiredUnclaimedPreparedAttempt(ctx, run)))
  );
}

export async function stopPreparedAttempt(
  ctx: MutationCtx,
  attempt: Doc<"analysisAttempts">,
  state: "unknown" | "failed",
) {
  if (attempt.basedOnVersionId) return;
  const run = await ctx.db
    .query("mediaPreparations")
    .withIndex("by_attempt", (q) => q.eq("attemptId", attempt._id))
    .unique();
  if (!run || run.state === "ready" || run.state === "failed") return;
  const expiredBeforeClaim =
    attempt.expiresAt <= Date.now() &&
    !attempt.taskId &&
    !attempt.resultVersionId &&
    (attempt.state === "queued" ||
      (attempt.state === "cancelled" &&
        attempt.diagnostic === "unclaimed_request_expired"));
  if (
    run.state === "unknown" &&
    !(state === "failed" && run.executor === "work_cloud" && expiredBeforeClaim)
  )
    return;
  const now = Date.now();
  await ctx.db.patch(run._id, {
    state,
    updatedAt: now,
    stages: [...run.stages, { stage: state, at: now }],
  });
  const source = await ctx.db.get(run.sourceId);
  if (
    source &&
    source.state !== "deleted" &&
    source.personalMedia?.runId === run._id
  )
    await ctx.db.patch(source._id, {
      personalMedia: { ...source.personalMedia, stage: state, updatedAt: now },
    });
}
