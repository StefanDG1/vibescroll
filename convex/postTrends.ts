import { v, ConvexError } from "convex/values";
import { query } from "./_generated/server";
import { access } from "./lib";
import { ensure, PolicyError } from "../packages/policy";
import { readablePostKey, readPostEngagement } from "./lib/postEngagementRead";
import { engagementEnabled } from "./lib/postEngagement";
import { knowledgeReadContext } from "./lib/knowledgeReadContext";

export const read = query({
  args: {
    organizationId: v.id("organizations"),
    windowDays: v.union(v.literal(7), v.literal(30)),
    dayUTC: v.number(),
  },
  returns: v.any(),
  handler: async (raw, { organizationId, windowDays, dayUTC }) => {
    const ctx = knowledgeReadContext(raw);
    const { actor } = await access(ctx, organizationId);
    ensure(
      Number.isSafeInteger(dayUTC) &&
        dayUTC % 86400000 === 0 &&
        dayUTC >= Date.UTC(2000, 0, 1) &&
        dayUTC <= Date.UTC(2100, 0, 1),
      "INVALID_INPUT",
      "Choose a UTC calendar day.",
    );
    const windowEnd = dayUTC + 86400000;
    const windowStart = windowEnd - windowDays * 86400000;
    const cards = await ctx.db
      .query("dashboardCards")
      .withIndex("by_org_kind_state", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("kind", "source")
          .eq("state", "ready"),
      )
      .order("desc")
      .take(13);
    const posts = [];
    const seen = new Set<string>();
    if (engagementEnabled())
      for (const card of cards.slice(0, 12)) {
        if (!card.sourceId) continue;
        const source = await ctx.db.get(card.sourceId);
        if (!source || source.organizationId !== organizationId) continue;
        try {
          const key = await readablePostKey(ctx, source);
          if (seen.has(key)) continue;
          seen.add(key);
          const counts = await readPostEngagement(ctx, source, actor._id);
          const [likes, saves, categories, sourceProposals] = await Promise.all([
            ctx.db
              .query("postEngagement")
              .withIndex("by_key_like_time", (q) =>
                q
                  .eq("key", key)
                  .eq("liked", true)
                  .gte("likeUpdatedAt", windowStart)
                  .lt("likeUpdatedAt", windowEnd),
              )
              .order("desc")
              .take(101),
            ctx.db
              .query("postEngagement")
              .withIndex("by_key_save_time", (q) =>
                q
                  .eq("key", key)
                  .gte("savedAt", windowStart)
                  .lt("savedAt", windowEnd),
              )
              .order("desc")
              .take(101),
            ctx.db
              .query("sourceCategories")
              .withIndex("by_source", (q) => q.eq("sourceId", source._id))
              .take(40),
            ctx.db
              .query("proposals")
              .withIndex("by_source", (q) => q.eq("sourceId", source._id))
              .take(51),
          ]);
          const windowLikes = Math.min(likes.length, 100);
          const windowSaves = Math.min(
            saves.filter((row) => row.saved).length,
            100,
          );
          const activeProposals = sourceProposals
            .slice(0, 50)
            .filter(
              (proposal) =>
                proposal.organizationId === organizationId &&
                proposal.review !== "rejected",
            );
          let proposalsCount = 0;
          let windowProposals = 0;
          let readyPlans = 0;
          let prsOpen = 0;
          let prsMerged = 0;
          let windowPrs = 0;
          for (const proposal of activeProposals) {
            proposalsCount += 1;
            const touchedAt = proposal.updatedAt ?? proposal.createdAt ?? 0;
            if (touchedAt >= windowStart && touchedAt < windowEnd) {
              windowProposals += 1;
            }
            const detail = proposal.detail as Record<string, any> | undefined;
            if (
              detail?.handoff ||
              proposal.review === "accepted" ||
              (proposal.disposition === "relevant" &&
                detail?.proposedChange &&
                Array.isArray(detail?.acceptanceCriteria) &&
                detail.acceptanceCriteria.length > 0)
            ) {
              readyPlans += 1;
            }
            const prs = Array.isArray(detail?.handoff?.githubPullRequests)
              ? detail.handoff.githubPullRequests
              : [];
            for (const pr of prs) {
              if (pr?.state === "open") prsOpen += 1;
              else if (pr?.state === "merged") prsMerged += 1;
              const prAt =
                typeof pr?.observedAt === "number" ? pr.observedAt : touchedAt;
              if (
                (pr?.state === "open" || pr?.state === "merged") &&
                prAt >= windowStart &&
                prAt < windowEnd
              ) {
                windowPrs += 1;
              }
            }
          }
          const buildActivity = proposalsCount + prsOpen * 2 + prsMerged * 3;
          let platform = "unknown platform";
          try {
            platform = new URL(source.url ?? source.canonical).hostname.replace(
              /^www\./,
              "",
            );
          } catch {
            /* No invented provider identity. */
          }
          posts.push({
            id: source._id,
            title: card.title,
            creator: source.linkPreview?.authorName
              ? `${source.linkPreview.authorName.slice(0, 100)} · ${platform}`
              : null,
            categories: [
              ...new Set(categories.map((c) => c.categoryKey)),
            ].slice(0, 12),
            likes: counts.likes,
            saves: counts.shares,
            windowLikes,
            windowSaves,
            proposals: proposalsCount,
            windowProposals,
            readyPlans,
            prsOpen,
            prsMerged,
            windowPrs,
            buildActivity,
            limited: likes.length > 100 || saves.length > 100 || sourceProposals.length > 50,
            activity: windowLikes + windowSaves,
          });
        } catch (error) {
          if (!(error instanceof PolicyError || error instanceof ConvexError))
            throw error;
        }
      }
    posts.sort(
      (a, b) =>
        b.prsMerged - a.prsMerged ||
        b.prsOpen - a.prsOpen ||
        b.proposals - a.proposals ||
        b.activity - a.activity ||
        b.saves - a.saves ||
        a.id.localeCompare(b.id),
    );
    const creators = new Map<
      string,
      {
        name: string;
        posts: number;
        activity: number;
        proposals: number;
        prsOpen: number;
        prsMerged: number;
        buildActivity: number;
        saves: number;
        limited: boolean;
      }
    >();
    const categories = new Map<
      string,
      {
        name: string;
        posts: number;
        activity: number;
        proposals: number;
        prsOpen: number;
        prsMerged: number;
        buildActivity: number;
        saves: number;
        limited: boolean;
      }
    >();
    for (const post of posts) {
      for (const [map, keys] of [
        [creators, post.creator ? [post.creator] : []],
        [categories, post.categories],
      ] as const)
        for (const name of keys) {
          const old = map.get(name) ?? {
            name,
            posts: 0,
            activity: 0,
            proposals: 0,
            prsOpen: 0,
            prsMerged: 0,
            buildActivity: 0,
            saves: 0,
            limited: false,
          };
          map.set(name, {
            name,
            posts: old.posts + 1,
            activity: old.activity + post.activity,
            proposals: old.proposals + post.proposals,
            prsOpen: old.prsOpen + post.prsOpen,
            prsMerged: old.prsMerged + post.prsMerged,
            buildActivity: old.buildActivity + post.buildActivity,
            saves: old.saves + post.saves,
            limited: old.limited || post.limited,
          });
        }
    }
    const sorted = (map: typeof creators) =>
      [...map.values()]
        .sort(
          (a, b) =>
            b.buildActivity - a.buildActivity ||
            b.activity - a.activity ||
            b.posts - a.posts ||
            a.name.localeCompare(b.name),
        )
        .slice(0, 6);
    return {
      enabled: engagementEnabled(),
      windowEnd,
      dayUTC,
      windowStart,
      windowDays,
      scope: "recent_requested_workspace_posts" as const,
      sample: {
        posts: posts.length,
        maximumPosts: 12,
        moreAvailable: cards.length > 12,
        maximumWindowRowsPerPostAndSignal: 100,
      },
      totals: {
        windowLikes: posts.reduce((n, p) => n + p.windowLikes, 0),
        windowSaves: posts.reduce((n, p) => n + p.windowSaves, 0),
        proposals: posts.reduce((n, p) => n + p.proposals, 0),
        windowProposals: posts.reduce((n, p) => n + p.windowProposals, 0),
        readyPlans: posts.reduce((n, p) => n + p.readyPlans, 0),
        prsOpen: posts.reduce((n, p) => n + p.prsOpen, 0),
        prsMerged: posts.reduce((n, p) => n + p.prsMerged, 0),
        windowPrs: posts.reduce((n, p) => n + p.windowPrs, 0),
        limited: posts.some((p) => p.limited),
      },
      posts,
      creators: sorted(creators),
      categories: sorted(categories),
      interpretation:
        "Workspace proposals and tracked pull requests on sampled posts alongside distinct-person requests saved to VibeScroll. Category/creator groups overlap. These are sampled VibeScroll counts, not source-platform popularity.",
      creditsSpent: 0,
      analysisStarted: false,
    };
  },
});
