import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { containsSecret, ensure } from "../packages/policy";
import { usablePostHeadline } from "../packages/sources/display";
import { sourceRetained } from "./lib/sourceAuthority";

export const backfill = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    actorId: v.id("users"),
    headlines: v.array(v.object({
      sourceId: v.id("sources"),
      generation: v.number(),
      updatedAt: v.number(),
      selectionRevision: v.number(),
      text: v.string(),
    })),
  },
  returns: v.object({ written: v.number(), kept: v.number(), changed: v.array(v.id("sources")) }),
  handler: async (ctx, { organizationId, actorId, headlines }) => {
    ensure(headlines.length <= 20, "INVALID_INPUT", "Use at most 20 headlines per batch.");
    const organization = await ctx.db.get(organizationId);
    const member = await ctx.db.query("memberships").withIndex("by_pair", (q) =>
      q.eq("organizationId", organizationId).eq("userId", actorId),
    ).unique();
    ensure(organization?.status === "active" && member?.role === "owner", "FORBIDDEN", "An active owned workspace is required.");

    const result = { written: 0, kept: 0, changed: [] as (typeof headlines)[number]["sourceId"][] };
    for (const entry of headlines) {
      const text = usablePostHeadline(entry.text);
      ensure(text && !containsSecret(text), "INVALID_INPUT", "A short post headline is required.");
      const source = await ctx.db.get(entry.sourceId);
      if (!source || source.organizationId !== organizationId || source.state === "deleted" ||
        !sourceRetained(source.sourceRetentionUntil) || source.generation !== entry.generation ||
        source.updatedAt !== entry.updatedAt || (source.analysisSelectionRevision ?? 0) !== entry.selectionRevision) {
        result.changed.push(entry.sourceId);
        continue;
      }
      if (source.postHeadline?.generation === source.generation || usablePostHeadline(source.analysis?.postTitle)) {
        result.kept++;
        continue;
      }
      await ctx.db.patch(source._id, { postHeadline: { text, generation: entry.generation } });
      result.written++;
    }
    return result;
  },
});
