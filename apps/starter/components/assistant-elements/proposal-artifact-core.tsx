"use client";
/* eslint-disable next/no-html-link-for-pages -- Transport-independent fallback anchors use host navigation; the website wrapper injects Next Link. */
// Adapted from assistant-ui ArtifactCard at 3fa379f814dadb02b9f9ad04e31c2d2ba92df094.
// Copyright (c) 2026 AgentbaseAI Inc. MIT; see licenses/assistant-ui-elements-3fa379f.txt.
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FolderGit2,
  MessageSquare,
  Minus,
  MoreHorizontal,
  Pencil,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Tag,
} from "lucide-react";
import type { FeedProposal } from "../../lib/home-feed";
import { projectLabel } from "../../lib/home-feed";
import type { TopicFit } from "../../lib/project-suggestions";
import { ProjectFitBreakdown } from "./project-fit-breakdown";
import { SettingsPanel } from "../settings-panel";
import { useProposalWork } from "../../lib/use-proposal-work";
import type { ProposalDraftStorage } from "../../lib/proposal-draft-memory";
import { ErrorState } from "./error-state";
import { ProposalWorkObservations } from "../proposal-work-observations";
import { ProposalActivity } from "./proposal-activity";
import { githubWorkUrl } from "../../lib/proposal-work-observations";
import { ProposalChatComposer } from "./proposal-chat-composer";
import { proposalCodexHandoff } from "../../lib/proposal-codex-handoff";
import { proposalReady, proposalStage, proposalStages } from "../../lib/proposal-stage";
import styles from "./proposal-artifact.module.css";

const dispositionMeta: Record<
  string,
  { label: string; hint: (repo: string) => string }
> = {
  needs_context: {
    label: "Needs context",
    hint: (repo) =>
      `Clarify what is missing or how you want this applied to ${repo}, or approve the draft directly if it already matches what you want.`,
  },
  no_fit: {
    label: "Not a code fit",
    hint: (repo) =>
      `The initial pass treated this post as reference material rather than a direct code change for ${repo}. Reply to adapt the scope, or approve it directly.`,
  },
  already_implemented: {
    label: "May already exist",
    hint: (repo) =>
      `A similar capability may already exist in ${repo}. Clarify what differs or what should be updated.`,
  },
  unsupported_claim: {
    label: "Needs verification",
    hint: () =>
      "Verify the source post's claim or add concrete requirements before turning this into a PR.",
  },
  defer: {
    label: "Deferred",
    hint: () =>
      "This draft is parked for later. Reply anytime or approve it directly to move into a PR.",
  },
};

function parseLines(raw: string, max: number) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, "").trim())
    .filter(Boolean)
    .slice(0, max);
}

export function ProposalArtifactCore({
  proposal: initialProposal,
  fit,
  href,
  sourceHref,
  proposalDescription,
  initiallyOpen = false,
  open: controlled,
  onOpenChange,
  call,
  enabled = false,
  readOnly = false,
  presentation = "inline",
  transport = "web",
  renderBrandIcon,
  renderProjectMark,
  renderLink,
  onNavigate,
  draftStorage,
  chatOnly = false,
  popup = false,
  startOnOpen = popup,
  localPreview = false,
}: {
  proposal: FeedProposal;
  call?: (operation: string, args: unknown) => Promise<any>;
  enabled?: boolean;
  readOnly?: boolean;
  presentation?: "inline" | "reader" | "feed";
  fit?: TopicFit;
  href: string;
  sourceHref?: string;
  proposalDescription?: string;
  initiallyOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  transport?: "web" | "mcp";
  renderBrandIcon?: (size: number) => ReactNode;
  renderProjectMark?: (name: string, repositoryId: string) => ReactNode;
  renderLink?: (href: string, children: ReactNode) => ReactNode;
  onNavigate?: (href: string) => void;
  draftStorage?: ProposalDraftStorage;
  chatOnly?: boolean;
  popup?: boolean;
  startOnOpen?: boolean;
  localPreview?: boolean;
}) {
  const [localOpen, setLocalOpen] = useState(initiallyOpen);
  const contentId = useId();
  const reader = presentation === "reader";
  const feed = presentation === "feed";
  const webReader = reader && transport === "web";
  const unifiedWeb = popup || (webReader && !chatOnly);
  const open = reader || (controlled ?? localOpen);
  const work = useProposalWork(
    initialProposal.id,
    enabled && open,
    call,
    transport,
    draftStorage,
    !readOnly && (startOnOpen || (chatOnly && !webReader)),
    !webReader || popup || unifiedWeb,
    startOnOpen && !readOnly,
  );
  const live = work.snapshot;
  const proposal: FeedProposal = live
    ? {
        ...initialProposal,
        ...live.body,
        proposedChange: live.body.proposedChange ?? undefined,
        benefitHypothesis: live.body.benefitHypothesis ?? null,
        risks: live.body.risks ?? [],
        nonGoals: live.body.nonGoals ?? [],
        verificationNeeds: live.body.verificationNeeds ?? [],
        version: live.version,
        review: live.review,
      }
    : initialProposal;
  const writable = enabled && !readOnly && !!live && live.current;
  const generating =
    live?.operation &&
    ["queued", "running", "unknown"].includes(live.operation.state);
  const issuePending =
    live?.issueOperation &&
    ["queued", "running", "unknown"].includes(live.issueOperation.state);
  const issue = live?.handoff?.publication ?? live?.handoff?.githubIssue;
  const [copied, setCopied] = useState<"prompt" | "marker" | false>(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editProblem, setEditProblem] = useState("");
  const [editChange, setEditChange] = useState("");
  const [editSteps, setEditSteps] = useState("");
  const [editChecks, setEditChecks] = useState("");
  const [editMarkReady, setEditMarkReady] = useState(true);
  const [editError, setEditError] = useState("");
  const discussionEndRef = useRef<HTMLDivElement>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevMessageCount = useRef(0);

  const preview = useEffectEvent(() => void work.previewIssue());
  const canPreview =
    !webReader &&
    !chatOnly &&
    enabled &&
    open &&
    !!live?.current &&
    live.body.disposition === "relevant" &&
    !live.handoff &&
    !generating;
  const previewVersion = live?.version;
  useEffect(() => {
    if (canPreview) preview();
  }, [canPreview, previewVersion]);

  useEffect(() => {
    return () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    };
  }, []);

  const ready = proposalReady(proposal);
  const trackedIssue = issue ? githubWorkUrl(issue.url, "issues") : null;
  const handoffReady = Boolean(
    trackedIssue || (live?.handoff && !live?.issueOperation),
  );
  const stage = proposalStage({
    review: proposal.review,
    ready,
    operationState: live?.operation?.state,
    issueState: live?.issueOperation?.state,
    issueConfirmed: !!issue,
    handoffReady,
  });
  const currentQuote =
    !!live &&
    work.quote?.version === live.version &&
    work.quote.discussionRevision === live.discussionRevision
      ? work.quote
      : undefined;
  const currentIssuePreview =
    !!live &&
    work.issuePreview?.version === live.version &&
    work.issuePreview.contextHash === live.contextHash
      ? work.issuePreview
      : undefined;
  const canReviewPlan = stage === "review";
  const messages = enabled ? work.messages : proposal.discussion;
  const messageCount = (messages?.length ?? 0) + (enabled && work.outgoing ? 1 : 0);
  const hasDiscussion = messageCount > 0;
  const name = projectLabel(proposal.projectName);
  const projectMark =
    renderProjectMark?.(proposal.projectName, proposal.projectId) ??
    (name === "VibeScroll" && renderBrandIcon ? (
      renderBrandIcon(30)
    ) : (
      <FolderGit2 size={21} aria-hidden="true" />
    ));

  useEffect(() => {
    if (!unifiedWeb) return;
    if (messageCount > prevMessageCount.current && prevMessageCount.current > 0) {
      discussionEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    prevMessageCount.current = messageCount;
  }, [messageCount, unifiedWeb]);

  const brief = [
    `# ${proposal.title}`,
    `Project: ${proposal.projectName}`,
    `VibeScroll plan version: ${proposal.version}`,
    `Proposal: ${href.startsWith("/") ? new URL(href, "https://scroll.companynerve.com").href : href}`,
    sourceHref && `Source post: ${new URL(sourceHref, "https://scroll.companynerve.com").href}`,
    issue && `GitHub issue: ${issue.url}`,
    proposal.currentProblem && `## Goal\n${proposal.currentProblem}`,
    proposal.proposedChange && `## Scope\n${proposal.proposedChange}`,
    proposal.benefitHypothesis && `## Expected impact\n${proposal.benefitHypothesis}`,
    proposal.steps?.length &&
      `## Steps\n${proposal.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}`,
    proposal.insightIds?.length &&
      `## Source evidence\n${proposal.insightIds.map((id) => `- ${id}`).join("\n")}`,
    proposal.acceptanceCriteria.length &&
      `## Acceptance checks\n${proposal.acceptanceCriteria.map((check) => `- ${check}`).join("\n")}`,
    proposal.risks?.length &&
      `## Risks\n${proposal.risks.map((item) => `- ${item}`).join("\n")}`,
    proposal.nonGoals?.length &&
      `## Non-goals\n${proposal.nonGoals.map((item) => `- ${item}`).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const popupDescription =
    proposal.proposedChange ?? proposalDescription ?? proposal.currentProblem;
  const pullRequest = live?.handoff?.githubPullRequests?.find(
    (entry) => entry.state === "open" || entry.state === "merged",
  );
  const canWriteMessage = writable && !issue && !live?.handoff && !work.uncertain;
  const changing = work.draft.trim().length > 0;
  const needsContext = !!live?.generatedVersion && !ready;
  const activeGeneration =
    live?.operation?.state === "queued" || live?.operation?.state === "running";
  const drafting = unifiedWeb && (work.starting || activeGeneration);
  const activePublication =
    live?.issueOperation?.state === "queued" ||
    live?.issueOperation?.state === "running";
  const trackedPullRequest = pullRequest
    ? githubWorkUrl(pullRequest.url, "pull")
    : null;
  const codex = proposalCodexHandoff({
    id: proposal.id,
    version: proposal.version,
    repo: live?.handoff?.repository ?? proposal.projectName,
    href,
    sourceHref,
    issueUrl: trackedIssue,
    handoffId: live?.handoff?.id ?? null,
  });
  const trackingTagSnippet = live?.handoff?.id
    ? `Proposal: ${href.startsWith("/") ? new URL(href, "https://scroll.companynerve.com").href : href}\n<!-- vibescroll-handoff:${live.handoff.id} -->`
    : null;

  const issueScope =
    currentIssuePreview &&
    `${currentIssuePreview.visibility === "public" ? "Public" : "Private"} GitHub issue · ${currentIssuePreview.repository}`;
  const projectHref = href.replace(
    /\/proposals\/[^/?#]+(?:[?#].*)?$/,
    `/projects/${encodeURIComponent(proposal.projectId)}`,
  );

  const copyText = useEffectEvent(
    async (text: string, kind: "prompt" | "marker" = "prompt") => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(kind);
        setCopyFailed(false);
        if (copiedTimer.current) clearTimeout(copiedTimer.current);
        copiedTimer.current = setTimeout(() => setCopied(false), 2400);
      } catch {
        setCopied(false);
        setCopyFailed(true);
      }
    },
  );

  function startEditing() {
    setEditTitle(proposal.title);
    setEditProblem(proposal.currentProblem ?? "");
    setEditChange(proposal.proposedChange ?? "");
    setEditSteps(
      (proposal.steps ?? [])
        .map((step) => step.replace(/^\s*(?:\d+[.)]|[-*])\s+/, ""))
        .join("\n"),
    );
    setEditChecks((proposal.acceptanceCriteria ?? []).join("\n"));
    setEditMarkReady(
      proposal.disposition === "relevant" ||
        Boolean(proposal.proposedChange && proposal.acceptanceCriteria.length),
    );
    setEditError("");
    setEditing(true);
  }

  async function submitInlineEdit(event: React.FormEvent) {
    event.preventDefault();
    const nextTitle = editTitle.trim();
    const nextProblem = editProblem.trim() || nextTitle;
    const nextChange = editChange.trim() || null;
    const nextSteps = parseLines(editSteps, 12);
    const nextChecks = parseLines(editChecks, 15);
    if (!nextTitle) {
      setEditError("Add a title before saving.");
      return;
    }
    if (editMarkReady && (!nextChange || nextChecks.length === 0)) {
      setEditError(
        "To mark ready for PR, include a proposed change and at least one acceptance check.",
      );
      return;
    }
    setEditError("");
    const body = {
      title: nextTitle.slice(0, 160),
      disposition: editMarkReady
        ? "relevant"
        : (proposal.disposition || "needs_context"),
      currentProblem: nextProblem.slice(0, 2000),
      proposedChange: nextChange ? nextChange.slice(0, 4000) : null,
      benefitHypothesis: proposal.benefitHypothesis ?? null,
      risks: proposal.risks ?? [],
      nonGoals: proposal.nonGoals ?? [],
      acceptanceCriteria: nextChecks,
      verificationNeeds: proposal.verificationNeeds ?? [],
      ...(nextSteps.length ? { steps: nextSteps } : {}),
    };
    await work.saveEdit(body);
    setEditing(false);
  }

  async function promoteDraftToReady() {
    if (!work.canSaveEdit || !proposal.proposedChange || !proposal.acceptanceCriteria.length)
      return;
    await work.saveEdit({
      title: proposal.title,
      disposition: "relevant",
      currentProblem: proposal.currentProblem || proposal.title,
      proposedChange: proposal.proposedChange,
      benefitHypothesis: proposal.benefitHypothesis ?? null,
      risks: proposal.risks ?? [],
      nonGoals: proposal.nonGoals ?? [],
      acceptanceCriteria: proposal.acceptanceCriteria,
      verificationNeeds: proposal.verificationNeeds ?? [],
      ...(proposal.steps?.length ? { steps: proposal.steps } : {}),
    });
  }

  function getUnifiedAction() {
    if (work.uncertain)
      return { label: "Check previous request", run: work.retryPending };
    if (live?.operation?.state === "unknown")
      return { label: "Check proposal status", run: work.refresh };
    if (
      live?.issueOperation?.errorCode === "BASE_CHANGED" ||
      work.recovery?.action === "review_project"
    )
      return { label: "Review project", href: projectHref };
    if (activePublication) return { label: "Preparing PR", disabled: true };
    if (issuePending || live?.issueOperation?.state === "failed") {
      return { label: "Check GitHub status", run: work.retryIssue };
    }
    if (trackedPullRequest)
      return {
        label: "Open pull request",
        icon: "pr" as const,
        href: trackedPullRequest,
      };
    if (handoffReady)
      return {
        label: "Open in Codex",
        icon: "external" as const,
        href: codex.href,
        copyHandoff: () => void copyText(codex.prompt, "prompt"),
      };
    if (currentIssuePreview)
      return {
        label: "Create tracking issue",
        run: work.approve,
        disabled: !writable,
      };
    if (ready && !changing)
      return {
        label: "Start PR",
        shortLabel: "Start PR",
        icon: "pr" as const,
        run: work.prepareHandoff,
        disabled: !writable,
      };
    if (needsContext && !changing)
      return {
        label: "Update proposal",
        shortLabel: "Update",
        run: work.refresh,
        disabled: true,
      };
    return {
      label: changing ? "Update proposal" : "Retry proposal",
      shortLabel: changing ? "" : "Retry",
      icon: "send" as const,
      run: () =>
        void (currentQuote
          ? changing
            ? work.send(true)
            : work.generate()
          : work.getQuote()),
      disabled:
        !canWriteMessage || (!currentQuote && !work.error && !work.quoteExpired),
      title: currentQuote && `Uses at most ${currentQuote.maximumCredits} credits`,
    };
  }

  const unifiedAction = unifiedWeb && !drafting && !editing && getUnifiedAction();
  const score =
    fit && fit.total > 0 ? Math.round((100 * fit.matched) / fit.total) : null;
  const showFitBadge =
    !feed && ready && score !== null && fit && (!webReader || (score > 0 && !handoffReady));
  const loadingSnapshot = enabled && live === undefined && !work.error;
  const dispositionInfo =
    needsContext && proposal.disposition !== "relevant"
      ? dispositionMeta[proposal.disposition]
      : undefined;
  const canPromoteDraft = Boolean(
    unifiedWeb &&
      !drafting &&
      !editing &&
      !ready &&
      !handoffReady &&
      writable &&
      work.canSaveEdit &&
      proposal.proposedChange &&
      proposal.acceptanceCriteria.length > 0,
  );
  const quickSuggestions = !canWriteMessage
    ? undefined
    : ready
      ? [
          "Make the steps more specific",
          "Keep this PR minimal and safe",
          "Add edge-case checks",
        ]
      : needsContext
        ? [
            "Scope this to the smallest useful PR",
            "Focus on the UI changes only",
            "Turn this into a concrete plan",
          ]
        : undefined;
  const hasGuardrails = Boolean(
    proposal.risks?.length ||
      proposal.nonGoals?.length ||
      proposal.verificationNeeds?.length,
  );
  const showDistinctGoal = Boolean(
    proposal.currentProblem &&
      proposal.proposedChange &&
      proposal.currentProblem.trim() !== proposal.proposedChange.trim(),
  );
  const canSaveFreeNote = Boolean(
    unifiedWeb &&
      canWriteMessage &&
      changing &&
      (work.error ||
        work.recovery?.action === "billing" ||
        work.recovery?.action === "refresh_quote"),
  );

  function toggle() {
    setLocalOpen(!open);
    onOpenChange?.(!open);
  }

  if (live === null)
    return (
      <ErrorState
        title="Plan unavailable"
        detail="Your access changed. Reopen this plan from your current workspace."
      />
    );

  const stageLabel = loadingSnapshot
    ? "Syncing…"
    : proposalStages[stage].label;

  return (
    <article
      className={styles.artifact}
      data-slot="artifact-card"
      data-proposal-id={proposal.id}
      data-expanded={open}
      data-presentation={presentation}
      data-web-reader={webReader || undefined}
      data-proposal-popup-artifact={popup || undefined}
      data-unified-web={unifiedWeb || undefined}
      data-first-proposal={(drafting && !live?.generatedVersion) || undefined}
      onClickCapture={
        onNavigate
          ? (event) => {
              const anchor = (event.target as Element).closest("a");
              if (anchor && event.currentTarget.contains(anchor)) {
                event.preventDefault();
                onNavigate(anchor.getAttribute("href") ?? href);
              }
            }
          : undefined
      }
    >
      <header className={styles.header}>
        {reader ? (
          !popup && (
            <div className={styles.readerIdentity}>
              {!webReader && <span className={styles.icon}>{projectMark}</span>}
              <span className={styles.label}>
                <strong title={proposal.projectName}>{name}</strong>
                {(!webReader || ready || proposal.version > 1) && (
                  <small>Version {proposal.version}</small>
                )}
              </span>
            </div>
          )
        ) : (
          <button
            type="button"
            className={styles.expand}
            aria-expanded={open}
            aria-controls={contentId}
            aria-label={`${open ? "Collapse" : "Expand"} ${feed ? proposal.title : `plan for ${name}`}`}
            onClick={toggle}
          >
            <span className={styles.icon}>{projectMark}</span>
            <span className={styles.label}>
              <strong title={feed ? proposal.title : proposal.projectName}>
                {feed ? proposal.title : name}
              </strong>
              {feed ? (
                <small>{name}</small>
              ) : (
                !ready && <small>Draft plan</small>
              )}
            </span>
            {feed &&
              (open ? (
                <Minus className={styles.feedDisclosure} size={16} aria-hidden="true" />
              ) : (
                <Plus className={styles.feedDisclosure} size={16} aria-hidden="true" />
              ))}
          </button>
        )}
        {reader ? (
          !popup && (
            <span
              className={styles.status}
              data-stage={webReader && !loadingSnapshot ? stage : undefined}
              data-loading={loadingSnapshot || undefined}
            >
              {webReader
                ? stageLabel
                : proposal.review === "unreviewed"
                  ? "Needs review"
                  : proposal.review.replaceAll("_", " ")}
            </span>
          )
        ) : (
          ready && <span className={styles.status}>Ready</span>
        )}
        {!reader && !feed && (
          <button
            type="button"
            className={styles.collapse}
            aria-label={`${open ? "Collapse" : "Expand"} ${proposal.title}`}
            aria-expanded={open}
            aria-controls={contentId}
            onClick={toggle}
          >
            <ChevronDown
              className={open ? styles.rotated : undefined}
              size={18}
              aria-hidden="true"
            />
          </button>
        )}
        {!reader && !feed && (
          <div className={styles.options}>
            <SettingsPanel
              title="Plan options"
              triggerLabel={`Plan options for ${name}`}
              trigger={<MoreHorizontal size={21} aria-hidden="true" />}
            >
              <h3>{proposal.title}</h3>
              <p>
                Version {proposal.version} ·{" "}
                {proposal.review.replaceAll("_", " ")}
              </p>
              {proposal.currentProblem && (
                <>
                  <h4>Goal</h4>
                  <p>{proposal.currentProblem}</p>
                </>
              )}
              <a className="button" href={href}>
                Open full plan
              </a>
              <p className="fine">
                Uses all retained post insights and the current project profile.
                Approving creates an issue; coding starts separately.
              </p>
            </SettingsPanel>
          </div>
        )}
        {showFitBadge && (
          <div className={styles.fit}>
            <SettingsPanel
              title={`Topic fit for ${name}`}
              triggerLabel={`Topic fit for ${name}: ${score} out of 100. Show breakdown`}
              trigger={
                <span>
                  Topic fit <strong>{score}/100</strong>
                  <ChevronDown size={13} aria-hidden="true" />
                </span>
              }
            >
              <ProjectFitBreakdown
                fit={fit}
                projectName={proposal.projectName}
              />
            </SettingsPanel>
          </div>
        )}
      </header>
      <div id={contentId} hidden={!open} className={styles.body}>
        <div className={styles.readArea}>
          {unifiedWeb && (
            <div className={styles.progressRow}>
              <ol
                className={styles.progressTrail}
                data-proposal-progress
                aria-label="Proposal progress"
              >
                <li data-state={ready || handoffReady || trackedPullRequest ? "done" : "current"}>
                  {(ready || handoffReady || trackedPullRequest) && (
                    <Check size={12} aria-hidden="true" />
                  )}
                  Draft
                </li>
                <li
                  data-state={
                    handoffReady || trackedPullRequest
                      ? "done"
                      : ready
                        ? "current"
                        : "pending"
                  }
                >
                  {(handoffReady || trackedPullRequest) && (
                    <Check size={12} aria-hidden="true" />
                  )}
                  Plan
                </li>
                <li
                  data-state={
                    pullRequest?.state === "merged"
                      ? "done"
                      : handoffReady || trackedPullRequest
                        ? "current"
                        : "pending"
                  }
                >
                  {pullRequest?.state === "merged" && (
                    <Check size={12} aria-hidden="true" />
                  )}
                  {pullRequest?.state === "merged"
                    ? "PR merged"
                    : trackedPullRequest
                      ? "PR open"
                      : "PR"}
                </li>
              </ol>
              <div className={styles.progressMeta}>
                {popup && !loadingSnapshot && (
                  <span className={styles.stageTag} data-stage={stage}>
                    {stageLabel}
                  </span>
                )}
                {!drafting && !editing && writable && work.canSaveEdit && (
                  <button
                    type="button"
                    className={styles.editTrigger}
                    onClick={startEditing}
                    aria-label="Edit proposal"
                  >
                    <Pencil size={13} aria-hidden="true" />
                    Edit
                  </button>
                )}
              </div>
            </div>
          )}

          {editing ? (
            <form className={styles.inlineEditor} onSubmit={(event) => void submitInlineEdit(event)}>
              <div className={styles.editorHead}>
                <strong>Edit plan directly</strong>
                <span>Saves immediately · 0 credits</span>
              </div>
              <label>
                <span>Title</span>
                <input
                  type="text"
                  value={editTitle}
                  maxLength={160}
                  onChange={(event) => setEditTitle(event.currentTarget.value)}
                  required
                />
              </label>
              <label>
                <span>Goal</span>
                <textarea
                  rows={2}
                  value={editProblem}
                  maxLength={2000}
                  onChange={(event) => setEditProblem(event.currentTarget.value)}
                />
              </label>
              <label>
                <span>Proposed change</span>
                <textarea
                  rows={4}
                  value={editChange}
                  maxLength={4000}
                  onChange={(event) => setEditChange(event.currentTarget.value)}
                />
              </label>
              <label>
                <span>Steps (one per line)</span>
                <textarea
                  rows={4}
                  value={editSteps}
                  onChange={(event) => setEditSteps(event.currentTarget.value)}
                />
              </label>
              <label>
                <span>Acceptance checks (one per line)</span>
                <textarea
                  rows={3}
                  value={editChecks}
                  onChange={(event) => setEditChecks(event.currentTarget.value)}
                />
              </label>
              <label className={styles.editorCheck}>
                <input
                  type="checkbox"
                  checked={editMarkReady}
                  onChange={(event) => setEditMarkReady(event.currentTarget.checked)}
                />
                <span>Mark ready for PR</span>
              </label>
              {editError && (
                <p className={styles.editorError} role="alert">
                  {editError}
                </p>
              )}
              <div className={styles.editorActions}>
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={work.busy}
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.approve}
                  disabled={work.busy}
                >
                  {work.busy ? "Saving…" : "Save plan"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={styles.titleBlock}>
                {reader && !popup ? (
                  <h2>{proposal.title}</h2>
                ) : (
                  !feed && (
                    <h3 className={popup ? styles.popupTitle : undefined}>
                      {proposal.title}
                    </h3>
                  )
                )}
              </div>

              {drafting ? (
                <div className={styles.draftingPreview}>
                  <ProposalActivity
                    label={
                      live?.operation?.state === "queued"
                        ? "Proposal queued"
                        : "Working on your proposal"
                    }
                  />
                  <div className={styles.draftingLines} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              ) : (
                <>
                  {unifiedWeb && dispositionInfo && (
                    <div
                      className={styles.dispositionBanner}
                      data-disposition={proposal.disposition}
                    >
                      <div className={styles.dispositionCopy}>
                        <strong>
                          <AlertCircle size={14} aria-hidden="true" />
                          {dispositionInfo.label}
                        </strong>
                        <p>{dispositionInfo.hint(name)}</p>
                      </div>
                      {canPromoteDraft && (
                        <button
                          type="button"
                          className={styles.promoteButton}
                          disabled={work.busy}
                          onClick={() => void promoteDraftToReady()}
                        >
                          <Check size={14} aria-hidden="true" />
                          Approve draft for PR
                        </button>
                      )}
                    </div>
                  )}

                  {unifiedWeb ? (
                    <div className={styles.specCard}>
                      {showDistinctGoal && (
                        <section className={styles.specSection}>
                          <h4>Goal</h4>
                          <p>{proposal.currentProblem}</p>
                        </section>
                      )}
                      {popupDescription && (
                        <section className={styles.specSection}>
                          <h4>{proposal.proposedChange ? "Proposed change" : "Goal"}</h4>
                          <p className={styles.chatDescription}>{popupDescription}</p>
                        </section>
                      )}
                      {proposal.benefitHypothesis && (
                        <section className={styles.specImpact}>
                          <h4>
                            <Sparkles size={13} aria-hidden="true" />
                            Expected impact
                          </h4>
                          <p>{proposal.benefitHypothesis}</p>
                        </section>
                      )}
                      {(proposal.steps?.length || proposal.acceptanceCriteria.length) ? (
                        popup ? (
                          <details className={styles.proposalDetails} open={ready}>
                            <summary>
                              <span>Proposal details</span>
                              <small>
                                {[
                                  proposal.steps?.length
                                    ? `${proposal.steps.length} ${proposal.steps.length === 1 ? "step" : "steps"}`
                                    : null,
                                  proposal.acceptanceCriteria.length
                                    ? `${proposal.acceptanceCriteria.length} ${proposal.acceptanceCriteria.length === 1 ? "check" : "checks"}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </small>
                            </summary>
                            {!!proposal.steps?.length && (
                              <div className={styles.specSubgroup}>
                                <h4>Steps</h4>
                                <ol className={styles.stepTimeline}>
                                  {proposal.steps.map((step, index) => (
                                    <li key={index}>
                                      <span className={styles.stepIndex} aria-hidden="true">
                                        {String(index + 1).padStart(2, "0")}
                                      </span>
                                      <span>{step.replace(/^\s*(?:\d+[.)]|[-*])\s+/, "")}</span>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            )}
                            {!!proposal.acceptanceCriteria.length && (
                              <div className={styles.specSubgroup}>
                                <h4>Acceptance checks</h4>
                                <ul className={styles.checkList}>
                                  {proposal.acceptanceCriteria.map((criterion, index) => (
                                    <li key={index}>
                                      <CheckCircle2 size={14} aria-hidden="true" />
                                      <span>{criterion}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </details>
                        ) : (
                          <>
                            {!!proposal.steps?.length && (
                              <section className={styles.specSection}>
                                <h3>Steps</h3>
                                <ol className={styles.stepTimeline}>
                                  {proposal.steps.map((step, index) => (
                                    <li key={index}>
                                      <span className={styles.stepIndex} aria-hidden="true">
                                        {String(index + 1).padStart(2, "0")}
                                      </span>
                                      <span>{step.replace(/^\s*(?:\d+[.)]|[-*])\s+/, "")}</span>
                                    </li>
                                  ))}
                                </ol>
                              </section>
                            )}
                            {!!proposal.acceptanceCriteria.length && (
                              <section className={styles.specSection}>
                                <h3>Acceptance checks</h3>
                                <ul className={styles.checkList}>
                                  {proposal.acceptanceCriteria.map((criterion, index) => (
                                    <li key={index}>
                                      <CheckCircle2 size={14} aria-hidden="true" />
                                      <span>{criterion}</span>
                                    </li>
                                  ))}
                                </ul>
                              </section>
                            )}
                          </>
                        )
                      ) : null}
                      {hasGuardrails && (
                        <details className={styles.guardrails}>
                          <summary>
                            <ShieldAlert size={14} aria-hidden="true" />
                            <span>Guardrails &amp; verification</span>
                            <small>
                              {[
                                proposal.risks?.length ? `${proposal.risks.length} risks` : null,
                                proposal.nonGoals?.length ? `${proposal.nonGoals.length} non-goals` : null,
                                proposal.verificationNeeds?.length
                                  ? `${proposal.verificationNeeds.length} checks`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                          </summary>
                          <div className={styles.guardrailsBody}>
                            {!!proposal.risks?.length && (
                              <div>
                                <h4>Risks</h4>
                                <ul>
                                  {proposal.risks.map((item, idx) => (
                                    <li key={idx}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {!!proposal.nonGoals?.length && (
                              <div>
                                <h4>Out of scope</h4>
                                <ul>
                                  {proposal.nonGoals.map((item, idx) => (
                                    <li key={idx}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {!!proposal.verificationNeeds?.length && (
                              <div>
                                <h4>Verification</h4>
                                <ul>
                                  {proposal.verificationNeeds.map((item, idx) => (
                                    <li key={idx}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </details>
                      )}
                    </div>
                  ) : (
                    <>
                      {reader && proposal.currentProblem && proposal.proposedChange && (
                        <section>
                          <h3>Goal</h3>
                          <p>{proposal.currentProblem}</p>
                        </section>
                      )}
                      {(proposal.proposedChange || proposal.currentProblem) && (
                        <section>
                          {reader ? (
                            <h3>{proposal.proposedChange ? "Proposed change" : "Goal"}</h3>
                          ) : (
                            <h4>{proposal.proposedChange ? "Change" : "Goal"}</h4>
                          )}
                          <p>{proposal.proposedChange ?? proposal.currentProblem ?? "—"}</p>
                        </section>
                      )}
                      {feed &&
                        !proposal.proposedChange &&
                        !proposal.currentProblem &&
                        !proposal.steps?.length &&
                        !proposal.acceptanceCriteria.length && (
                          <p>No proposal details yet.</p>
                        )}
                      {((!reader && !feed) || !!proposal.steps?.length) && (
                        <section>
                          {reader ? <h3>Steps</h3> : <h4>Steps</h4>}
                          {proposal.steps?.length ? (
                            <ol>
                              {proposal.steps.map((step, index) => (
                                <li key={index}>
                                  {step.replace(/^\s*(?:\d+[.)]|[-*])\s+/, "")}
                                </li>
                              ))}
                            </ol>
                          ) : (
                            <p className={styles.placeholder}>—</p>
                          )}
                        </section>
                      )}
                      {((!reader && !feed) || proposal.acceptanceCriteria.length > 0) && (
                        <section>
                          {reader ? <h3>Acceptance checks</h3> : <h4>Checks</h4>}
                          {proposal.acceptanceCriteria.length ? (
                            <ul>
                              {proposal.acceptanceCriteria.map((criterion, index) => (
                                <li key={index}>{criterion}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className={styles.placeholder}>—</p>
                          )}
                        </section>
                      )}
                    </>
                  )}
                </>
              )}
            </>
          )}

          {!chatOnly && <ProposalWorkObservations handoff={live?.handoff} />}

          {(webReader
            ? hasDiscussion
            : (!reader && !feed) || enabled || !!proposal.discussion?.length) && (
            <div
              className={styles.discussion}
              role={unifiedWeb ? "log" : undefined}
              aria-label={popup ? "Proposal conversation" : "Plan discussion"}
            >
              {unifiedWeb && (
                <div className={styles.discussionHeader}>
                  <span className={styles.discussionTitle}>
                    <MessageSquare size={14} aria-hidden="true" />
                    Discussion
                    <small>{messageCount}</small>
                  </span>
                  {enabled && work.hasOlder && (
                    <button
                      type="button"
                      className={styles.olderButton}
                      disabled={work.busy}
                      onClick={() => void work.loadOlder()}
                    >
                      Load earlier
                    </button>
                  )}
                </div>
              )}
              {messages?.map((message) => (
                <div
                  className={styles.message}
                  key={message.id}
                  data-author-role={message.role}
                >
                  <span className={styles.avatar}>
                    {message.role === "assistant"
                      ? (renderBrandIcon?.(22) ?? (
                          <FolderGit2 size={16} aria-hidden="true" />
                        ))
                      : message.author.slice(0, 1)}
                  </span>
                  <div className={styles.messageBody}>
                    <div className={styles.messageMeta}>
                      <strong>{message.author}</strong>
                      {"proposalVersion" in message && message.proposalVersion ? (
                        <span className={styles.messageVersion}>
                          v{message.proposalVersion}
                        </span>
                      ) : null}
                    </div>
                    <p>{message.body}</p>
                  </div>
                </div>
              ))}
              {enabled && work.outgoing && (
                <div
                  className={styles.message}
                  data-author-role="user"
                  data-message-status={work.outgoing.status}
                >
                  <span className={styles.avatar} aria-hidden="true">
                    Y
                  </span>
                  <div className={styles.messageBody}>
                    <div className={styles.messageMeta}>
                      <strong>You</strong>
                    </div>
                    <p>{work.outgoing.text}</p>
                    <div className={styles.messageFoot}>
                      <output className={styles.messageStatus}>
                        {work.outgoing.status === "sending"
                          ? "Sending…"
                          : work.outgoing.status === "sent"
                            ? "Sent"
                            : work.outgoing.status === "unconfirmed"
                              ? "Send unconfirmed"
                              : "Could not send"}
                      </output>
                      {work.outgoing.status === "unconfirmed" && (
                        <button
                          type="button"
                          className={styles.messageRetry}
                          disabled={work.busy || !writable}
                          onClick={() => void work.retryPending()}
                        >
                          Retry
                        </button>
                      )}
                      {work.outgoing.status === "failed" && (
                        <button
                          type="button"
                          className={styles.messageRetry}
                          disabled={
                            work.busy ||
                            !writable ||
                            work.outgoing.text !== work.draft.trim() ||
                            (!!live?.generatedVersion && (!work.quote || !!generating))
                          }
                          onClick={() => void work.send(unifiedWeb)}
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
              <div ref={discussionEndRef} />
            </div>
          )}
        </div>

        {enabled && (
          <>
            {(chatOnly || webReader) && live === undefined && !work.error && (
              <output className={styles.progress}>Loading proposal…</output>
            )}
            {webReader && live && !live.current && !live.handoff && (
              <p className={styles.target}>
                The project or post context has changed. Open the latest proposal
                before editing.
              </p>
            )}
            {!unifiedWeb && work.uncertain && !work.error && !work.outgoing && (
              <ErrorState
                title="Confirm the previous action"
                detail="The exact request key is saved. Refresh this plan's status or recover that same request before starting another action."
                action={
                  <>
                    <button type="button" onClick={() => void work.refresh()}>
                      Refresh plan status
                    </button>
                    <button
                      type="button"
                      onClick={() => void work.retryPending()}
                    >
                      Recover same request
                    </button>
                  </>
                }
              />
            )}
            {work.error && (
              <ErrorState
                title={work.recovery?.title ?? "Plan action needs attention"}
                detail={work.error}
                action={
                  canSaveFreeNote ? (
                    <div className={styles.recoveryActions}>
                      <button
                        type="button"
                        disabled={work.busy}
                        onClick={() => void work.saveComment()}
                      >
                        Save note (0 credits)
                      </button>
                      <a href={codex.href}>Open in Codex</a>
                    </div>
                  ) : popup ? undefined : work.recovery?.action === "review_project" ? (
                    renderLink ? (
                      renderLink(projectHref, "Review project")
                    ) : (
                      <a href={projectHref}>Review project</a>
                    )
                  ) : work.uncertain && work.outgoing ? (
                    <button type="button" onClick={() => void work.refresh()}>
                      Refresh plan status
                    </button>
                  ) : work.uncertain ? (
                    <>
                      <button type="button" onClick={() => void work.refresh()}>
                        Refresh plan status
                      </button>
                      <button
                        type="button"
                        onClick={() => void work.retryPending()}
                      >
                        Recover same request
                      </button>
                    </>
                  ) : work.recovery?.action === "billing" ? (
                    renderLink ? (
                      renderLink(
                        "/app?view=billing&tier=pro",
                        "Review personal billing",
                      )
                    ) : (
                      <a href="/app?view=billing&tier=pro">
                        Review personal billing
                      </a>
                    )
                  ) : work.recovery?.action === "review_access" ? (
                    renderLink ? (
                      renderLink(
                        href.replace(
                          /\/proposals\/[^/?#]+(?:[?#].*)?$/,
                          "/connections",
                        ),
                        "Review Connections",
                      )
                    ) : (
                      <a
                        href={href.replace(
                          /\/proposals\/[^/?#]+(?:[?#].*)?$/,
                          "/connections",
                        )}
                      >
                        Review Connections
                      </a>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        void (work.recovery?.action === "refresh_quote"
                          ? work.getQuote()
                          : work.refresh())
                      }
                    >
                      {work.recovery?.action === "refresh_quote"
                        ? "Refresh plan and quote"
                        : "Refresh plan status"}
                    </button>
                  )
                }
              />
            )}
            {live?.operation &&
              (!unifiedWeb || !activeGeneration) &&
              (!webReader || live.operation.state !== "complete") && (
                <output className={styles.progress}>
                  {live.operation.state === "queued"
                    ? "Plan queued"
                    : live.operation.state === "running"
                      ? "Generating plan…"
                      : live.operation.state === "unknown"
                        ? "Provider usage needs confirmation. No second request was started."
                        : live.operation.state === "stale"
                          ? "Your context changed. The saved plan was preserved."
                          : live.operation.state === "failed"
                            ? "Plan generation stopped. Your draft is preserved."
                            : "Plan ready"}
                </output>
              )}
            {!webReader &&
              (live?.generatedVersion ? (
                <p className={styles.target}>
                  AI reply · up to {work.quote?.maximumCredits ?? 3} credits
                </p>
              ) : work.quote ? (
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={
                    work.busy || work.uncertain || !writable || !!generating
                  }
                  title="GLM Flash with no-training routing. Only confirmed provider usage is charged; unused reserved credits return to your account."
                  onClick={() => void work.generate()}
                >
                  Generate plan · up to {work.quote.maximumCredits} credits
                </button>
              ) : (
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={
                    work.busy ||
                    work.uncertain ||
                    !writable ||
                    !!generating ||
                    !!issuePending
                  }
                  onClick={() => void work.getQuote()}
                >
                  {proposal.steps?.length
                    ? "Update plan with credits"
                    : chatOnly
                      ? "Check credit limit"
                      : "Generate plan with credits"}
                </button>
              ))}
          </>
        )}

        {!webReader &&
          (!feed || chatOnly) &&
          (!reader || enabled) &&
          (!chatOnly || !!live) && (
            <div className={styles.composer}>
              <textarea
                aria-label={
                  enabled
                    ? "Plan discussion"
                    : "Proposal discussion, not connected yet"
                }
                placeholder={
                  chatOnly && !live?.generatedVersion
                    ? "Add a direction for the draft…"
                    : "Suggest a change…"
                }
                rows={1}
                maxLength={4000}
                disabled={!writable || work.busy || work.uncertain}
                value={work.draft}
                onChange={(event) => work.updateDraft(event.target.value)}
              />
              <button
                type="button"
                aria-label={
                  live?.generatedVersion ? "Send and update plan" : "Save message"
                }
                title={
                  live?.generatedVersion
                    ? "Save this message and generate a revised plan within the displayed credit limit."
                    : "Save feedback. Generating a plan uses the separate credit quote."
                }
                disabled={
                  !writable ||
                  work.busy ||
                  work.uncertain ||
                  !work.draft.trim() ||
                  (!!live?.generatedVersion && (!!generating || !work.quote))
                }
                onClick={() => void work.send()}
              >
                <Send size={19} aria-hidden="true" />
              </button>
            </div>
          )}

        {enabled && !unifiedWeb && work.hasOlder && (
          <button
            className={styles.secondary}
            type="button"
            disabled={work.busy}
            onClick={() => void work.loadOlder()}
          >
            Earlier messages
          </button>
        )}

        {unifiedWeb && enabled ? (
          <>
            {activePublication && (
              <ProposalActivity label="Creating tracking issue" />
            )}
            {currentIssuePreview && (
              <div className={styles.handoffReview}>
                <strong>{issueScope}</strong>
                <p>
                  VibeScroll will track the linked issue, pull request, and checks
                  here.
                </p>
                <div className={styles.handoffLinks}>
                  <button
                    type="button"
                    disabled={work.busy}
                    onClick={work.cancelIssuePreview}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {copyFailed && (
              <label className={styles.copyFallback}>
                <span>Codex prompt</span>
                <textarea readOnly rows={5} value={codex.prompt} />
              </label>
            )}
            {unifiedAction && (
              <div className={styles.chatDock}>
                <ProposalChatComposer
                  value={work.draft}
                  onChange={work.updateDraft}
                  readOnly={
                    !canWriteMessage ||
                    !!currentIssuePreview ||
                    (!needsContext && !ready && !live?.generatedVersion)
                  }
                  suggestions={quickSuggestions}
                  action={{ ...unifiedAction, busy: work.busy }}
                  meta={
                    changing && currentQuote ? (
                      <>≤ {currentQuote.maximumCredits} cr</>
                    ) : changing && !work.error && !work.quoteExpired ? (
                      <>Checking quote…</>
                    ) : undefined
                  }
                  status={
                    copied === "prompt"
                      ? "Copied prompt to clipboard."
                      : copied === "marker"
                        ? "Copied PR tracking tag."
                        : needsContext && !changing
                          ? "Reply to refine this draft, or approve it directly above."
                          : undefined
                  }
                  placeholder={
                    needsContext
                      ? "Add context or ask to adjust this plan…"
                      : "Refine steps, scope, or checks…"
                  }
                />
                <div className={styles.dockActions}>
                  {handoffReady ? (
                    <>
                      {trackedPullRequest && (
                        <a className={styles.dockPill} href={codex.href}>
                          Open in Codex
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        className={styles.dockPill}
                        data-desktop-copy={!trackedPullRequest || undefined}
                        onClick={() => void copyText(codex.prompt, "prompt")}
                      >
                        {copied === "prompt" ? (
                          <Check size={13} aria-hidden="true" />
                        ) : (
                          <Copy size={13} aria-hidden="true" />
                        )}
                        {copied === "prompt" ? "Copied prompt" : "Copy prompt"}
                      </button>
                      {trackingTagSnippet && !trackedPullRequest && (
                        <button
                          type="button"
                          className={styles.dockPill}
                          title="Include in any PR description so VibeScroll tracks PR status and CI checks automatically"
                          onClick={() => void copyText(trackingTagSnippet, "marker")}
                        >
                          {copied === "marker" ? (
                            <Check size={13} aria-hidden="true" />
                          ) : (
                            <Tag size={13} aria-hidden="true" />
                          )}
                          {copied === "marker" ? "Copied PR tag" : "Copy PR tag"}
                        </button>
                      )}
                      {trackedIssue && (
                        <a
                          className={styles.dockPill}
                          href={trackedIssue}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Tracking issue
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      )}
                    </>
                  ) : writable && !work.uncertain ? (
                    <>
                      {ready && (
                        <button
                          type="button"
                          className={styles.dockPill}
                          onClick={() => void copyText(brief, "prompt")}
                        >
                          {copied === "prompt" ? (
                            <Check size={13} aria-hidden="true" />
                          ) : (
                            <Copy size={13} aria-hidden="true" />
                          )}
                          {copied === "prompt" ? "Copied brief" : "Copy brief"}
                        </button>
                      )}
                      {!ready && (
                        <>
                          <a className={styles.dockPill} href={codex.href}>
                            Open in Codex
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            className={styles.dockPill}
                            onClick={() => void copyText(codex.prompt, "prompt")}
                          >
                            {copied === "prompt" ? (
                              <Check size={13} aria-hidden="true" />
                            ) : (
                              <Copy size={13} aria-hidden="true" />
                            )}
                            {copied === "prompt" ? "Copied prompt" : "Copy prompt"}
                          </button>
                        </>
                      )}
                      {changing && (
                        <button
                          type="button"
                          className={styles.dockPill}
                          disabled={work.busy}
                          onClick={() => void work.saveComment()}
                        >
                          Save note (0 cr)
                        </button>
                      )}
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </>
        ) : chatOnly && webReader ? (
          <div
            className={
              canReviewPlan || issue ? styles.stageActions : styles.feedFooter
            }
          >
            <a
              className={canReviewPlan || issue ? styles.approve : undefined}
              href={issue?.url ?? href}
              target={issue ? "_blank" : undefined}
              rel={issue ? "noreferrer" : undefined}
            >
              {issue
                ? "Open issue"
                : canReviewPlan
                  ? "Review plan"
                  : "Open proposal"}
            </a>
          </div>
        ) : feed || chatOnly ? (
          <div className={styles.feedFooter}>
            {renderLink ? (
              renderLink(href, "Open full proposal")
            ) : (
              <a href={href}>Open full proposal</a>
            )}
          </div>
        ) : handoffReady ? (
          <div className={styles.issueActions}>
            {trackedPullRequest ? (
              <a
                className={styles.approve}
                href={trackedPullRequest}
                target="_blank"
                rel="noreferrer"
              >
                Open pull request
              </a>
            ) : transport === "web" ? (
              <a className={styles.approve} href={codex.href}>
                Open in Codex
              </a>
            ) : null}
            {issue && (
              <a
                className={styles.secondary}
                href={issue.url}
                target="_blank"
                rel="noreferrer"
              >
                Open issue
              </a>
            )}
            <button
              className={styles.secondary}
              type="button"
              onClick={() => void copyText(codex.prompt, "prompt")}
            >
              {copied === "prompt" ? "Copied" : "Copy work prompt"}
            </button>
            {copyFailed && (
              <label>
                Copy this work prompt
                <textarea readOnly rows={5} value={codex.prompt} />
              </label>
            )}
          </div>
        ) : live?.handoff ? (
          <>
            <output className={styles.progress}>
              {live.issueOperation?.state === "complete"
                ? "Issue published"
                : live.issueOperation?.state === "queued"
                  ? "Issue queued"
                  : live.issueOperation?.state === "running"
                    ? "Creating issue…"
                    : live.issueOperation?.state === "failed" &&
                        live.issueOperation.errorCode === "BASE_CHANGED"
                      ? "Repository changed. Refresh its snapshot and review a new plan."
                      : "Publication needs confirmation or GitHub setup."}
            </output>
            {live.issueOperation &&
              !(
                live.issueOperation.state === "failed" &&
                live.issueOperation.errorCode === "BASE_CHANGED"
              ) &&
              ["failed", "unknown"].includes(live.issueOperation.state) && (
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={work.busy || work.uncertain || !writable}
                  onClick={() => void work.retryIssue()}
                >
                  {live.issueOperation.state === "unknown"
                    ? "Check existing publication"
                    : "Retry issue publication"}
                </button>
              )}
          </>
        ) : reader && !enabled ? (
          <p className={styles.readerUnavailable}>
            {localPreview
              ? "Open your signed-in workspace to generate a plan."
              : "Plan discussion and issue actions are unavailable."}
          </p>
        ) : webReader && (!ready || !writable) ? null : (
          <>
            {webReader && !currentIssuePreview ? (
              <div className={styles.stageActions}>
                <button
                  className={styles.approve}
                  type="button"
                  disabled={work.busy || work.uncertain || !!generating}
                  aria-busy={work.busy}
                  onClick={() => void work.prepareHandoff()}
                >
                  Start PR
                </button>
              </div>
            ) : (
              <div className={webReader ? styles.stageActions : undefined}>
                {work.issuePreview && (
                  <p className={styles.target}>
                    {work.issuePreview.visibility === "public"
                      ? "Public"
                      : "Private"}{" "}
                    issue · {work.issuePreview.repository} · Version{" "}
                    {work.issuePreview.version}
                  </p>
                )}
                <button
                  type="button"
                  className={styles.approve}
                  title={
                    !enabled
                      ? "Issue creation from this view is not available in the demo"
                      : undefined
                  }
                  disabled={
                    !writable ||
                    !ready ||
                    work.busy ||
                    work.uncertain ||
                    !!generating ||
                    !work.issuePreview ||
                    work.issuePreview.version !== live?.version
                  }
                  onClick={() => void work.approve()}
                >
                  {!webReader && <Check size={19} aria-hidden="true" />}
                  Approve &amp; create issue
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
}
