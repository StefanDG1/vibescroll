import { describe, expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { prepared } from "./chat-proposal-fixture";
import { summarizeProposalsBySource } from "../packages/proposals/activity";

describe("proposal build-activity projection parity (direct /posts vs full proposals query)", () => {
  it("produces identical per-post activity counts from libraryContext and proposals", async () => {
    const f = await prepared();
    const now = Date.now();
    await f.t.run(async (ctx) => {
      // 1. Draft proposal (not ready, 0 PRs)
      await ctx.db.insert("proposals", {
        organizationId: f.org,
        sourceId: f.sourceId,
        repositoryId: f.projectId,
        baseSha: "abc123",
        profileVersion: 1,
        title: "Draft proposal",
        disposition: "needs_context",
        review: "pending",
        version: 1,
        detail: { schemaVersion: "chat-proposal-v1", proposedChange: "Draft" },
        createdAt: now,
        updatedAt: now,
      });
      // 2. Ready plan with 1 open PR and 1 merged PR
      await ctx.db.insert("proposals", {
        organizationId: f.org,
        sourceId: f.sourceId,
        repositoryId: f.projectId,
        baseSha: "abc123",
        profileVersion: 1,
        title: "Shipped + open PR proposal",
        disposition: "relevant",
        review: "accepted",
        version: 2,
        detail: {
          schemaVersion: "chat-proposal-v1",
          proposedChange: "Ship feature",
          acceptanceCriteria: ["Works end-to-end"],
          handoff: {
            id: "handoff-1",
            githubPullRequests: [
              { number: 201, state: "open", observedAt: now },
              { number: 202, state: "merged", observedAt: now },
            ],
          },
        },
        createdAt: now,
        updatedAt: now,
      });
      // 3. Rejected proposal (must be excluded in both views)
      await ctx.db.insert("proposals", {
        organizationId: f.org,
        sourceId: f.sourceId,
        repositoryId: f.projectId,
        baseSha: "abc123",
        profileVersion: 1,
        title: "Rejected proposal",
        disposition: "no_fit",
        review: "rejected",
        version: 1,
        detail: { schemaVersion: "chat-proposal-v1" },
        createdAt: now,
        updatedAt: now,
      });
    });

    const [directLibrary, fullProposals] = await Promise.all([
      f.owner.query(api.product.libraryContext, { organizationId: f.org }),
      f.owner.query(api.product.proposals, { organizationId: f.org }),
    ]);

    const fromDirectRoute = summarizeProposalsBySource(directLibrary.proposals);
    const fromFullQuery = summarizeProposalsBySource(fullProposals);

    expect(fromDirectRoute.get(f.sourceId)).toEqual({
      proposals: 2,
      ready: 1,
      prsOpen: 1,
      prsMerged: 1,
    });
    expect(fromDirectRoute).toEqual(fromFullQuery);
  });

  it("negative proof: catches the pre-PR-#228 stripped libraryContext projection missing PR counts", () => {
    const fullOverviewProposals = [
      {
        _id: "p1",
        sourceId: "s1",
        review: "accepted",
        disposition: "relevant",
        detail: {
          proposedChange: "Ship it",
          acceptanceCriteria: ["Passes"],
          handoff: {
            githubPullRequests: [{ state: "open" }, { state: "merged" }],
          },
        },
      },
    ];
    // Pre-PR-#228 libraryContext dropped detail and omitted ready/prsOpen/prsMerged
    const strippedPre228 = fullOverviewProposals.map(({ _id, sourceId, review, disposition }) => ({
      _id,
      sourceId,
      review,
      disposition,
    }));

    expect(summarizeProposalsBySource(strippedPre228)).not.toEqual(
      summarizeProposalsBySource(fullOverviewProposals),
    );
  });
});
