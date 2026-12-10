type ProposalStageInput = {
  review?: string;
  ready: boolean;
  operationState?: string;
  issueState?: string;
  issueConfirmed?: boolean;
  handoffReady?: boolean;
};

export const proposalStages = {
  draft: { label: "Draft", action: "Open draft" },
  generating: { label: "Generating", action: "Check status" },
  attention: { label: "Needs attention", action: "Check status" },
  review: { label: "Ready for review", action: "Review plan" },
  approved: { label: "Ready for PR", action: "Open proposal" },
  publishing: { label: "Preparing PR", action: "Check status" },
  published: { label: "Ready for PR", action: "Open proposal" },
  deferred: { label: "Deferred", action: "Open proposal" },
  rejected: { label: "Rejected", action: "Open proposal" },
} as const;

export type ProposalStage = keyof typeof proposalStages;

type PlanContent = {
  disposition?: string;
  proposedChange?: string | null;
  acceptanceCriteria?: string[];
};

export function proposalReady(plan: PlanContent) {
  return (
    plan.disposition === "relevant" &&
    !!plan.proposedChange &&
    !!plan.acceptanceCriteria?.length
  );
}

export function listProposalStage(proposal: {
  disposition?: string;
  review?: string;
  workStatus?: { operationState?: string; issueState?: string };
  detail?: PlanContent & {
    handoff?: { id?: string; publication?: unknown; githubIssue?: unknown };
  };
}): ProposalStage {
  return proposalStage({
    review: proposal.review,
    ready: proposalReady({
      ...proposal.detail,
      disposition: proposal.disposition,
    }),
    issueConfirmed: !!(
      proposal.detail?.handoff?.publication ??
      proposal.detail?.handoff?.githubIssue
    ),
    handoffReady: !!proposal.detail?.handoff,
    operationState: proposal.workStatus?.operationState,
    issueState: proposal.workStatus?.issueState,
  });
}

export function proposalStage({
  review,
  ready,
  operationState,
  issueState,
  issueConfirmed,
  handoffReady,
}: ProposalStageInput): ProposalStage {
  if (issueConfirmed) return "published";
  if (issueState === "failed" || issueState === "unknown") return "attention";
  if (issueState === "queued" || issueState === "running") return "publishing";
  if (handoffReady) return "approved";
  if (review === "accepted") return "approved";
  if (review === "deferred") return "deferred";
  if (review === "rejected") return "rejected";
  if (review === "needs_context") return "attention";
  if (
    operationState === "unknown" ||
    operationState === "failed" ||
    operationState === "stale"
  )
    return "attention";
  if (operationState === "queued" || operationState === "running")
    return "generating";
  return ready ? "review" : "draft";
}
