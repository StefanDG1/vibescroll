export type ProposalPullRequestLike = {
  state?: string;
  observedAt?: number;
};

export type ProposalDetailLike = {
  handoff?: {
    githubPullRequests?: ReadonlyArray<ProposalPullRequestLike | null | undefined>;
  } | null;
  proposedChange?: unknown;
  acceptanceCriteria?: ReadonlyArray<unknown> | null;
};

export type ProposalActivityInput = {
  sourceId?: string;
  review?: string;
  disposition?: string;
  ready?: boolean;
  prsOpen?: number;
  prsMerged?: number;
  detail?: ProposalDetailLike | Record<string, unknown> | null;
};

export type ProposalActivitySummary = {
  ready: boolean;
  prsOpen: number;
  prsMerged: number;
};

export type PostActivityTotals = {
  proposals: number;
  ready: number;
  prsOpen: number;
  prsMerged: number;
};

function pullRequestsFromDetail(
  detail: ProposalActivityInput["detail"],
): ReadonlyArray<ProposalPullRequestLike> {
  if (!detail || typeof detail !== "object") return [];
  const handoff = (detail as ProposalDetailLike).handoff;
  const list = handoff?.githubPullRequests;
  if (!Array.isArray(list)) return [];
  return list.filter((item): item is ProposalPullRequestLike => Boolean(item && typeof item === "object"));
}

/**
 * Single source of truth for proposal readiness and tracked PR counts across
 * Convex projections (`libraryContext`, `postTrends`) and web clients (`/posts`).
 * Works identically on full proposal documents (`overview`) and pre-summarized
 * projections (`libraryContext`).
 */
export function summarizeProposalActivity(
  proposal: ProposalActivityInput,
): ProposalActivitySummary {
  const prs = pullRequestsFromDetail(proposal.detail);
  const prsOpen =
    typeof proposal.prsOpen === "number"
      ? proposal.prsOpen
      : prs.filter((pr) => pr.state === "open").length;
  const prsMerged =
    typeof proposal.prsMerged === "number"
      ? proposal.prsMerged
      : prs.filter((pr) => pr.state === "merged").length;

  const detail = proposal.detail as ProposalDetailLike | undefined | null;
  const ready =
    typeof proposal.ready === "boolean"
      ? proposal.ready
      : Boolean(
          detail?.handoff ||
            proposal.review === "accepted" ||
            (proposal.disposition === "relevant" &&
              Boolean(detail?.proposedChange) &&
              Array.isArray(detail?.acceptanceCriteria) &&
              detail.acceptanceCriteria.length > 0),
        );

  return { ready, prsOpen, prsMerged };
}

export function summarizeProposalsBySource(
  proposals: ReadonlyArray<ProposalActivityInput>,
): Map<string, PostActivityTotals> {
  const bySource = new Map<string, PostActivityTotals>();
  for (const proposal of proposals) {
    if (!proposal.sourceId || proposal.review === "rejected") continue;
    const prev = bySource.get(proposal.sourceId) ?? {
      proposals: 0,
      ready: 0,
      prsOpen: 0,
      prsMerged: 0,
    };
    const summary = summarizeProposalActivity(proposal);
    bySource.set(proposal.sourceId, {
      proposals: prev.proposals + 1,
      ready: prev.ready + (summary.ready ? 1 : 0),
      prsOpen: prev.prsOpen + summary.prsOpen,
      prsMerged: prev.prsMerged + summary.prsMerged,
    });
  }
  return bySource;
}
