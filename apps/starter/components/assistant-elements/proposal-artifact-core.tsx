"use client";
/* eslint-disable next/no-html-link-for-pages -- Transport-independent fallback anchors use host navigation; the website wrapper injects Next Link. */
// Adapted from assistant-ui ArtifactCard at 3fa379f814dadb02b9f9ad04e31c2d2ba92df094.
// Copyright (c) 2026 AgentbaseAI Inc. MIT; see licenses/assistant-ui-elements-3fa379f.txt.
import {
  useEffect,
  useEffectEvent,
  useId,
  useState,
  type ReactNode,
} from "react";
import {
  Check,
  ChevronDown,
  FolderGit2,
  MoreHorizontal,
  Minus,
  Plus,
  Send,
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
  const open = reader || (controlled ?? localOpen);
  const work = useProposalWork(
    initialProposal.id,
    enabled && open,
    call,
    transport,
    draftStorage,
    !readOnly && (startOnOpen || (chatOnly && !webReader)),
    !webReader || popup,
    startOnOpen && !readOnly,
  );
  const live = work.snapshot;
  const proposal: FeedProposal = live
    ? {
        ...initialProposal,
        ...live.body,
        proposedChange: live.body.proposedChange ?? undefined,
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
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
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
    !!live && work.quote?.version === live.version &&
    work.quote.discussionRevision === live.discussionRevision
      ? work.quote
      : undefined;
  const currentIssuePreview =
    !!live && work.issuePreview?.version === live.version &&
    work.issuePreview.contextHash === live.contextHash
      ? work.issuePreview
      : undefined;
  const isRevision = !!live?.generatedVersion;
  const feedbackLabel = isRevision ? "Revision instructions" : "Proposal note";
  const feedbackAction = isRevision
    ? currentQuote
      ? `Request revision · up to ${currentQuote.maximumCredits} credits`
      : "Request revision"
    : "Save note";
  const showEstimate =
    webReader && !popup && !!live && !ready && !isRevision && writable && !generating && !work.starting &&
    !live.handoff && !["rejected", "deferred", "approved"].includes(stage);
  const canReviewPlan = stage === "review";
  const messages = enabled ? work.messages : proposal.discussion;
  const hasDiscussion = !!messages?.length || (enabled && !!work.outgoing);
  const name = projectLabel(proposal.projectName);
  const projectMark = renderProjectMark?.(proposal.projectName, proposal.projectId) ??
    (name === "VibeScroll" && renderBrandIcon ? renderBrandIcon(30) : <FolderGit2 size={21} aria-hidden="true" />);
  const brief = [
    `# ${proposal.title}`,
    `Project: ${proposal.projectName}`,
    `VibeScroll plan version: ${proposal.version}`,
    `Proposal: ${href.startsWith("/") ? new URL(href, "https://scroll.companynerve.com").href : href}`,
    sourceHref && `Source post: ${new URL(sourceHref, "https://scroll.companynerve.com").href}`,
    issue && `GitHub issue: ${issue.url}`,
    proposal.currentProblem && `## Goal\n${proposal.currentProblem}`,
    proposal.proposedChange && `## Scope\n${proposal.proposedChange}`,
    proposal.steps?.length && `## Steps\n${proposal.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}`,
    proposal.insightIds?.length && `## Source evidence\n${proposal.insightIds.map((id) => `- ${id}`).join("\n")}`,
    proposal.acceptanceCriteria.length && `## Acceptance checks\n${proposal.acceptanceCriteria.map((check) => `- ${check}`).join("\n")}`,
  ].filter(Boolean).join("\n\n");

  const popupDescription = proposal.proposedChange ?? proposalDescription ?? proposal.currentProblem;
  const pullRequest = live?.handoff?.githubPullRequests?.find((entry) => entry.state === "open" || entry.state === "merged");
  const canWriteMessage = writable && !issue && !live?.handoff && !work.uncertain;
  const changing = work.draft.trim().length > 0;
  const needsContext = !!live?.generatedVersion && !ready;
  const activeGeneration = live?.operation?.state === "queued" || live?.operation?.state === "running";
  const drafting = popup && (work.starting || activeGeneration);
  const activePublication = live?.issueOperation?.state === "queued" || live?.issueOperation?.state === "running";
  const trackedPullRequest = pullRequest ? githubWorkUrl(pullRequest.url, "pull") : null;
  const codex = proposalCodexHandoff({
    id: proposal.id,
    version: proposal.version,
    repo: live?.handoff?.repository ?? proposal.projectName,
    href,
    sourceHref,
    issueUrl: trackedIssue,
    handoffId: live?.handoff?.id ?? null,
  });

  const issueScope = currentIssuePreview && `${currentIssuePreview.visibility === "public" ? "Public" : "Private"} GitHub issue · ${currentIssuePreview.repository}`;
  const projectHref = href.replace(/\/proposals\/[^/?#]+(?:[?#].*)?$/, `/projects/${encodeURIComponent(proposal.projectId)}`);
  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(popup ? codex.prompt : brief);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }
  function getPopupAction() {
    if (work.uncertain) return { label: "Check previous request", run: work.retryPending };
    if (live?.operation?.state === "unknown") return { label: "Check proposal status", run: work.refresh };
    if (live?.issueOperation?.errorCode === "BASE_CHANGED" || work.recovery?.action === "review_project")
      return { label: "Review project", href: projectHref };
    if (activePublication) return { label: "Preparing PR", disabled: true };
    if (issuePending || live?.issueOperation?.state === "failed") {
      return { label: "Check GitHub status", run: work.retryIssue };
    }
    if (trackedPullRequest) return { label: "Open pull request", href: trackedPullRequest };
    if (handoffReady) return {
      label: "Open in Codex",
      href: codex.href,
      copyHandoff: () => void copyBrief(),
    };
    if (currentIssuePreview) return { label: "Create tracking issue", run: work.approve, disabled: !writable };
    if (ready && !changing) return { label: "Start PR", shortLabel: "Start PR", run: work.prepareHandoff, disabled: !writable };
    if (needsContext && !changing) return { label: "Update proposal", shortLabel: "Update", run: work.refresh, disabled: true };
    return {
      label: changing ? "Update proposal" : "Retry proposal",
      shortLabel: changing ? "" : "Retry",
      run: () => void (currentQuote ? (changing ? work.send(true) : work.generate()) : work.getQuote()),
      disabled: !canWriteMessage || (!currentQuote && !work.error && !work.quoteExpired),
      title: currentQuote && `Uses at most ${currentQuote.maximumCredits} credits`,
    };
  }
  const popupAction = popup && !drafting && getPopupAction();
  const score =
    fit && fit.total > 0 ? Math.round((100 * fit.matched) / fit.total) : null;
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
  return (
    <article
      className={styles.artifact}
      data-slot="artifact-card"
      data-proposal-id={proposal.id}
      data-expanded={open}
      data-presentation={presentation}
      data-web-reader={webReader || undefined}
      data-proposal-popup-artifact={popup || undefined}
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
        {reader ? !popup && (
          <div className={styles.readerIdentity}>
            {!webReader && <span className={styles.icon}>
              {projectMark}
            </span>}
            <span className={styles.label}>
              <strong title={proposal.projectName}>{name}</strong>
              {(!webReader || ready) && <small>Version {proposal.version}</small>}
            </span>
          </div>
        ) : (
          <button
            type="button"
            className={styles.expand}
            aria-expanded={open}
            aria-controls={contentId}
            aria-label={`${open ? "Collapse" : "Expand"} ${feed ? proposal.title : `plan for ${name}`}`}
            onClick={toggle}
          >
            <span className={styles.icon}>
              {projectMark}
            </span>
            <span className={styles.label}>
              <strong title={feed ? proposal.title : proposal.projectName}>
                {feed ? proposal.title : name}
              </strong>
              {feed ? <small>{name}</small> : !ready && <small>Draft plan</small>}
            </span>
            {feed && (open
              ? <Minus className={styles.feedDisclosure} size={16} aria-hidden="true" />
              : <Plus className={styles.feedDisclosure} size={16} aria-hidden="true" />
            )}
          </button>
        )}
        {reader ? (!popup && (
          <span className={styles.status} data-stage={webReader ? stage : undefined}>
            {webReader ? proposalStages[stage].label : proposal.review === "unreviewed"
              ? "Needs review"
              : proposal.review.replaceAll("_", " ")}
          </span>
        )) : (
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
        {!feed && ready && score !== null && fit && (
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
          {popup && (
            <ol className={styles.progressTrail} data-proposal-progress aria-label="Proposal progress">
              <li data-state={ready || handoffReady || trackedPullRequest ? "done" : "current"}>Draft</li>
              <li data-state={handoffReady || trackedPullRequest ? "done" : ready ? "current" : "pending"}>Plan</li>
              <li data-state={pullRequest?.state === "merged" ? "done" : handoffReady || trackedPullRequest ? "current" : "pending"}>
                {pullRequest?.state === "merged" ? "PR merged" : trackedPullRequest ? "PR open" : "PR"}
              </li>
            </ol>
          )}
          {reader && !popup ? <h2>{proposal.title}</h2>
            : !feed && <h3 className={popup ? styles.popupTitle : undefined}>{proposal.title}</h3>}
          {drafting ? (
            <div className={styles.draftingPreview}>
              <ProposalActivity label={live?.operation?.state === "queued" ? "Proposal queued" : "Working on your proposal"} />
              <div className={styles.draftingLines} aria-hidden="true"><i /><i /><i /></div>
            </div>
          ) : popup && popupDescription && <p className={styles.chatDescription}>{popupDescription}</p>}
          {popup && (proposal.steps?.length || proposal.acceptanceCriteria.length) ? (
            <details className={styles.proposalDetails} open={ready}>
              <summary>Proposal details</summary>
              {!!proposal.steps?.length && <><h4>Steps</h4><ol>{proposal.steps.map((step, index) => <li key={index}>{step.replace(/^\s*(?:\d+[.)]|[-*])\s+/, "")}</li>)}</ol></>}
              {!!proposal.acceptanceCriteria.length && <><h4>Acceptance checks</h4><ul>{proposal.acceptanceCriteria.map((criterion, index) => <li key={index}>{criterion}</li>)}</ul></>}
            </details>
          ) : null}
          {reader && !popup && proposal.currentProblem && proposal.proposedChange && (
            <section>
              <h3>Goal</h3>
              <p>{proposal.currentProblem}</p>
            </section>
          )}
          {!popup && (proposal.proposedChange || proposal.currentProblem) && (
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
          {!popup && ((!reader && !feed) || !!proposal.steps?.length) && (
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
          {!popup && ((!reader && !feed) || proposal.acceptanceCriteria.length > 0) && (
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
          {!chatOnly && <ProposalWorkObservations handoff={live?.handoff} />}
          {(webReader ? hasDiscussion : (!reader && !feed) || enabled || !!proposal.discussion?.length) && (
            <div className={styles.discussion} role={popup ? "log" : undefined} aria-label={popup ? "Proposal conversation" : "Plan discussion"}>
              {messages?.map(
                (message) => (
                  <div className={styles.message} key={message.id} data-author-role={message.role}>
                    <span className={styles.avatar}>
                      {message.role === "assistant"
                        ? (renderBrandIcon?.(29) ?? (
                            <FolderGit2 size={21} aria-hidden="true" />
                          ))
                        : message.author.slice(0, 1)}
                    </span>
                    <div>
                      <strong>{message.author}</strong>
                      <p>{message.body}</p>
                    </div>
                  </div>
                ),
              )}
              {enabled && work.outgoing && (
                <div className={styles.message} data-author-role="user" data-message-status={work.outgoing.status}>
                  <span className={styles.avatar} aria-hidden="true">Y</span>
                  <div>
                    <strong>You</strong>
                    <p>{work.outgoing.text}</p>
                    <output className={styles.messageStatus}>
                      {work.outgoing.status === "sending" ? "Sending…"
                        : work.outgoing.status === "sent" ? "Sent"
                        : work.outgoing.status === "unconfirmed" ? "Send unconfirmed"
                        : "Could not send"}
                    </output>
                    {!popup && work.outgoing.status === "unconfirmed" && (
                      <button type="button" className={styles.messageRetry}
                        disabled={work.busy || !writable}
                        onClick={() => void work.retryPending()}>Retry message</button>
                    )}
                    {!popup && work.outgoing.status === "failed" && (
                      <button type="button" className={styles.messageRetry}
                        disabled={work.busy || !writable || work.outgoing.text !== work.draft.trim() ||
                          (!!live?.generatedVersion && (!work.quote || !!generating))}
                        onClick={() => void work.send()}>Retry message</button>
                    )}
                  </div>
                </div>
              )}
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
                The project or post context has changed. Open the latest proposal before editing.
              </p>
            )}
            {!popup && work.uncertain && !work.error && !work.outgoing && (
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
                  popup ? undefined : work.recovery?.action === "review_project" ? (
                    renderLink ? renderLink(projectHref, "Review project") : <a href={projectHref}>Review project</a>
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
            {live?.operation && (!popup || !activeGeneration) && (!webReader || live.operation.state !== "complete") && (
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
            {webReader && !popup && work.starting && !generating && <ProposalActivity label="Working on your proposal" />}
            {showEstimate && !work.error && (
              <div className={styles.stageActions}>
                <p className={styles.target} aria-live="polite">
                  {currentQuote
                    ? "The estimate applies to this version of your proposal."
                    : work.quoteExpired
                      ? "This estimate expired. Review a new estimate to continue."
                      : "Review the credit estimate before generating your plan."}
                </p>
                <button className={styles.approve} type="button"
                  disabled={work.busy || work.uncertain}
                  aria-busy={work.busy}
                  onClick={() => void (currentQuote ? work.generate() : work.getQuote())}>
                  {currentQuote
                    ? `Generate plan · up to ${currentQuote.maximumCredits} credits`
                    : "Review credit estimate"}
                </button>
              </div>
            )}
            {!webReader && (live?.generatedVersion ? (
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
                  : chatOnly ? "Check credit limit" : "Generate plan with credits"}
              </button>
            ))}
          </>
        )}
        {webReader && writable && !popup && (
          <details className={styles.feedback}>
            <summary>{isRevision ? "Request a revision" : "Add a note"}</summary>
            <div className={styles.feedbackForm}>
              <label htmlFor={`${contentId}-feedback`}>{feedbackLabel}</label>
              <textarea id={`${contentId}-feedback`}
                rows={3}
                maxLength={4000}
                disabled={work.busy || work.uncertain}
                value={work.draft}
                onChange={(event) => work.updateDraft(event.target.value)} />
              <div className={styles.feedbackActions}>
                {isRevision && work.quoteExpired && (
                  <p className={styles.target}>The revision estimate expired.</p>
                )}
                {isRevision && !currentQuote ? (
                  <button className={styles.secondary} type="button"
                    disabled={work.busy || work.uncertain || !!generating}
                    onClick={() => void work.getQuote()}>
                    Review revision estimate
                  </button>
                ) : (
                  <button className={styles.secondary} type="button"
                    disabled={work.busy || work.uncertain || !work.draft.trim() ||
                      (isRevision && !!generating)}
                    onClick={() => void work.send()}>
                    <Send size={15} aria-hidden="true" />
                    {feedbackAction}
                  </button>
                )}
              </div>
            </div>
          </details>
        )}
        {!webReader && (!feed || chatOnly) && (!reader || enabled) && (!chatOnly || !!live) && (
          <div className={styles.composer}>
            <textarea
              aria-label={
                enabled
                  ? "Plan discussion"
                  : "Proposal discussion, not connected yet"
              }
              placeholder={chatOnly && !live?.generatedVersion ? "Add a direction for the draft…" : "Suggest a change…"}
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
        {enabled && work.hasOlder && (
          <button
            className={styles.secondary}
            type="button"
            disabled={work.busy}
            onClick={() => void work.loadOlder()}
          >
            Earlier messages
          </button>
        )}
        {popup && enabled ? (
          <>
            {activePublication && <ProposalActivity label="Creating tracking issue" />}
            {currentIssuePreview && (
              <div className={styles.handoffReview}>
                <strong>{issueScope}</strong>
                <p>VibeScroll will track the linked issue, pull request, and checks here.</p>
                <div className={styles.handoffLinks}>
                  <button type="button" disabled={work.busy} onClick={work.cancelIssuePreview}>Cancel</button>
                </div>
              </div>
            )}
            {copyFailed && <label>Codex prompt<textarea readOnly rows={5} value={codex.prompt} /></label>}
            {popupAction && <div className={styles.chatDock}>
              <ProposalChatComposer
                value={work.draft}
                onChange={work.updateDraft}
                readOnly={!canWriteMessage || !!currentIssuePreview || (!needsContext && !ready && !live?.generatedVersion)}
                action={{ ...popupAction, busy: work.busy }}
                status={copied ? "Handoff copied. Paste it into a Codex task."
                  : needsContext && !changing ? "Add the missing details to continue." : undefined}
                placeholder={needsContext ? "Add missing context…" : "Suggest a change…"}
              />
              {handoffReady && <div className={styles.handoffLinks}>
                {trackedIssue && <a href={trackedIssue} target="_blank" rel="noreferrer">Tracking issue</a>}
                <button type="button" data-desktop-copy={!trackedPullRequest || undefined} onClick={() => void copyBrief()}>Copy prompt</button>
              </div>}
              {!handoffReady && writable && !ready && !work.uncertain && (
                <div className={styles.handoffLinks}>
                  <a href={codex.href}>Open in Codex</a>
                  <button type="button" onClick={() => void copyBrief()}>Copy prompt</button>
                </div>
              )}
            </div>}
          </>
        ) : chatOnly && webReader ? (
          <div className={canReviewPlan || issue ? styles.stageActions : styles.feedFooter}>
            <a className={canReviewPlan || issue ? styles.approve : undefined}
              href={issue?.url ?? href}
              target={issue ? "_blank" : undefined}
              rel={issue ? "noreferrer" : undefined}>
              {issue ? "Open issue" : canReviewPlan ? "Review plan" : "Open proposal"}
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
              <a className={styles.approve} href={codex.href}>Open in Codex</a>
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
              onClick={() =>
                void navigator.clipboard
                  .writeText(
                    codex.prompt,
                  )
                  .then(() => setCopied(true))
                  .catch(() => {
                    setCopied(false);
                    setCopyFailed(true);
                  })
              }
            >
              {copied ? "Copied" : "Copy work prompt"}
            </button>
            {copyFailed && (
              <label>
                Copy this work prompt
                <textarea
                  readOnly
                  rows={5}
                  value={codex.prompt}
                />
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
                <button className={styles.approve} type="button"
                  disabled={work.busy || work.uncertain || !!generating}
                  aria-busy={work.busy}
                  onClick={() => void work.prepareHandoff()}>
                  Start PR
                </button>
              </div>
            ) : <div className={webReader ? styles.stageActions : undefined}>
              {work.issuePreview && (
                <p className={styles.target}>
                  {work.issuePreview.visibility === "public"
                    ? "Public"
                    : "Private"}{" "}
                  issue · {work.issuePreview.repository} · Version {work.issuePreview.version}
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
            </div>}
          </>
        )}
      </div>
    </article>
  );
}
