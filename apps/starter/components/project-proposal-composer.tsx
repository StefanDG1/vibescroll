"use client";
import { ProjectMark } from "./project-mark";
import { postTopicName, projectLabel } from "../lib/home-feed";
import compact from "./compact-projects.module.css";
import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  FolderInput,
  Plus,
  Search,
} from "lucide-react";
import { Button } from "@companynerve/ui";
import { SettingsPanel } from "./settings-panel";
import { ProposalArtifactCore } from "./assistant-elements/proposal-artifact-core";
import { ProposalActivity } from "./assistant-elements/proposal-activity";
import type { FeedProposal } from "../lib/home-feed";
import { proposalReady, proposalStage } from "../lib/proposal-stage";
import { ProjectFitBreakdown } from "./assistant-elements/project-fit-breakdown";
import type {
  TopicFit,
  ProjectHistory,
  ProjectPriority,
} from "../lib/project-suggestions";
import { projectProposalDraft } from "../../../packages/contracts/project-proposal-draft";
import type { z } from "zod";
import type { saveProjectProposalInput } from "../../../packages/contracts/chat-proposals";

type SaveInput = z.infer<typeof saveProjectProposalInput>;
type Project = { id: string; name: string };
export type ApplyToPost = {
  open: (keyboard?: boolean) => void;
  openPrimary?: (keyboard?: boolean) => void;
  closeWorkspace?: () => void;
};

const shortStageLabel: Record<string, string> = {
  draft: "Draft",
  generating: "Drafting",
  attention: "Needs attention",
  review: "Ready",
  approved: "Ready for PR",
  publishing: "Preparing PR",
  published: "Ready for PR",
  deferred: "Deferred",
  rejected: "Rejected",
};

export function ProjectProposalComposer({
  organizationId,
  sourceId,
  analysisVersionId,
  insight,
  insights,
  sourceTitle,
  projects,
  compactProjects,
  existingProposals,
  suggestions,
  disabled,
  call,
  onNavigate,
  onContinue,
  onSaved,
  onPreferencesChange,
  initialGoal = "",
  aiFirst = false,
  localPreview = false,
  showRepositoryIcons = false,
  quickActionHost,
  applyRef,
  hideQuickApply = false,
  inlineWorkspace = false,
  onFocusProjects,
  onExpandOtherProjects,
  onWorkspaceOpenChange,
}: {
  organizationId: string;
  sourceId: string;
  analysisVersionId: string;
  insight: { id: string; title: string; claim: string };
  insights?: { id: string; title?: string; claim: string }[];
  sourceTitle?: string;
  projects: Project[];
  compactProjects?: Project[];
  existingProposals?: FeedProposal[];
  suggestions: (Project & {
    topics: string[];
    fit?: TopicFit;
    history?: ProjectHistory;
    priority?: ProjectPriority;
    priorityRevision?: number;
  })[];
  disabled: boolean;
  call: (operation: string, args: unknown) => Promise<any>;
  onNavigate?: (url: string) => void | Promise<void>;
  onContinue?: (proposalId: string) => Promise<void>;
  onSaved?: (proposalId: string) => void;
  onPreferencesChange?: () => void;
  initialGoal?: string;
  aiFirst?: boolean;
  localPreview?: boolean;
  showRepositoryIcons?: boolean;
  quickActionHost?: HTMLSpanElement | null;
  applyRef?: Ref<ApplyToPost>;
  hideQuickApply?: boolean;
  inlineWorkspace?: boolean;
  onFocusProjects?: () => void;
  onExpandOtherProjects?: () => void;
  onWorkspaceOpenChange?: (open: boolean) => void;
}) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [animateEntry, setAnimateEntry] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const [otherQuery, setOtherQuery] = useState("");
  const [highlighted, setHighlighted] = useState(false);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [projectId, setProjectId] = useState(
    suggestions[0]?.id ?? projects[0]?.id ?? "",
  );
  const contextInsights = insights ?? [insight];
  const [title, setTitle] = useState(
    (sourceTitle ?? insight.title).slice(0, 160),
  );
  const [customGoal, setGoal] = useState(initialGoal);
  const goal = customGoal;
  const [change, setChange] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [savedId, setSavedId] = useState<string>();
  const [chatProposal, setChatProposal] = useState<FeedProposal>();
  const pickedProject = projects.find((project) => project.id === projectId);
  const pickedName = projectLabel(
    chatProposal?.projectName ?? pickedProject?.name ?? "your project",
  );
  const [continuing, setContinuing] = useState(false);
  const [continued, setContinued] = useState(false);
  const pending = useRef<SaveInput | null>(null);
  const flight = useRef(false);
  const projectChoices = useRef<HTMLDivElement>(null);
  const projectChoicesHeading = useRef<HTMLHeadingElement>(null);
  const otherPopoverRef = useRef<HTMLDivElement>(null);
  const editorId = `${uid}-proposal-editor`;
  const locked = submitting || uncertain || !!savedId;

  useEffect(() => {
    return () => {
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!otherOpen || typeof document === "undefined") return;
    function onPointerDown(event: PointerEvent) {
      if (
        otherPopoverRef.current &&
        event.target instanceof Node &&
        !otherPopoverRef.current.contains(event.target)
      ) {
        setOtherOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOtherOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [otherOpen]);

  function updateOpen(next: boolean) {
    setOpen(next);
    onWorkspaceOpenChange?.(next);
  }

  function revealProjects(keyboard = false) {
    onFocusProjects?.();
    const target = projectChoicesHeading.current ?? projectChoices.current;
    target?.scrollIntoView({ block: "nearest", behavior: "instant" });
    if (keyboard) projectChoicesHeading.current?.focus({ preventScroll: true });
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    setHighlighted(true);
    highlightTimer.current = setTimeout(() => setHighlighted(false), 680);
  }
  function existingPlan(id: string) {
    if (chatProposal?.projectId === id) return chatProposal;
    const history = suggestions.find((item) => item.id === id)?.history;
    return (
      history?.samePost.find(
        (plan) => plan.current && plan.review !== "rejected",
      ) ??
      existingProposals?.find(
        (plan) => plan.projectId === id && plan.review !== "rejected",
      )
    );
  }
  const visibleSuggestions = suggestions
    .filter(
      (p) =>
        (p.fit?.matched ?? p.topics.length) > 0 ||
        p.history?.samePost.some(
          (plan) => plan.current && plan.review !== "rejected",
        ),
    )
    .sort(
      (a, b) =>
        Number(
          b.history?.samePost.some(
            (plan) => plan.current && plan.review !== "rejected",
          ) ?? false,
        ) -
        Number(
          a.history?.samePost.some(
            (plan) => plan.current && plan.review !== "rejected",
          ) ?? false,
        ),
    )
    .slice(0, 3);
  function choose(id: string, keyboard = false) {
    if (flight.current || (uncertain && id !== projectId)) return;
    if (id !== projectId) setError("");
    if (aiFirst && savedId && id !== projectId) {
      setChatProposal(undefined);
      setSavedId(undefined);
      pending.current = null;
    }
    if (!locked || (aiFirst && savedId)) setProjectId(id);
    updateOpen(true);
    if (aiFirst) {
      setAnimateEntry(!keyboard);
      const selectedProject = projects.find((project) => project.id === id);
      if (selectedProject && id !== chatProposal?.projectId && !localPreview)
        void save(undefined, selectedProject);
    }
  }
  function openDiscussion(proposal: FeedProposal, keyboard = false) {
    if (flight.current || (uncertain && !savedId)) return;
    if (savedId !== proposal.id) {
      setProjectId(proposal.projectId);
      setChatProposal(proposal);
      setSavedId(proposal.id);
      setGoal(initialGoal);
      setError("");
      pending.current = null;
    }
    setAnimateEntry(!keyboard);
    updateOpen(true);
  }
  async function save(event?: React.FormEvent, selectedProject = pickedProject) {
    event?.preventDefault();
    const selectedId = selectedProject?.id ?? projectId;
    if (flight.current || disabled || (savedId && selectedId === projectId)) return;
    const selectedGoal = aiFirst ? initialGoal : goal;
    if (!aiFirst && !pending.current && (!title.trim() || !goal.trim())) {
      setError("Add a title and a goal for this proposal.");
      return;
    }
    flight.current = true;
    setSubmitting(true);
    setError("");
    try {
      if (!pending.current) {
        const context = await call("projectPlanningContext", {
          sourceId,
          projectId: selectedId,
          analysisVersionId,
        });
        // Resolve the complete, authorized version on the server. A compact
        // reader may display only a preview of its insights.
        const insightIds = context.source.insights.map(
          (item: { id: string }) => item.id,
        );
        pending.current = await projectProposalDraft({
          sourceId,
          projectId: selectedId,
          analysisVersionId,
          insightIds,
          contextHash: context.contextHash,
          title: aiFirst ? insight.title.slice(0, 160) : title,
          goal: aiFirst
            ? selectedGoal.trim() ||
              "Find a useful, feasible improvement for this project using the attached post insights."
            : goal,
          change: aiFirst ? "" : change,
        });
      }
      const result = await call("projectProposalSave", pending.current);
      if (!result?.proposalId) throw Error("Save was not confirmed.");
      setSavedId(result.proposalId);
      if (aiFirst && selectedProject) {
        setChatProposal({
          ...pending.current.body,
          id: result.proposalId,
          projectId: selectedId,
          projectName: selectedProject.name,
          version: result.version ?? 1,
          review: "unreviewed",
          currentProblem: pending.current.body.currentProblem ?? undefined,
          proposedChange: undefined,
        });
      }
      onSaved?.(result.proposalId);
      setUncertain(false);
    } catch (failure) {
      const rejected =
        !!failure &&
        typeof failure === "object" &&
        "outcome" in failure &&
        failure.outcome === "rejected";
      if (rejected) {
        pending.current = null;
        setUncertain(false);
      } else setUncertain(!!pending.current);
      setError(
        pending.current && !rejected
          ? "Save was not confirmed. Retry to check the same request; your draft is preserved."
          : rejected && "code" in failure && failure.code === "APPROVAL_STALE"
            ? "The post or project changed. Your draft is preserved. Review it and save again."
            : failure instanceof Error
              ? failure.message
              : "Could not save this proposal. Your draft is preserved.",
      );
    } finally {
      flight.current = false;
      setSubmitting(false);
    }
  }
  function navigate(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!onNavigate) return;
    event.preventDefault();
    Promise.resolve(onNavigate(event.currentTarget.href)).catch(() =>
      setError(
        "The host did not open the page. Open VibeScroll in your browser to continue.",
      ),
    );
  }
  async function continueInChat() {
    if (!savedId || !onContinue || continuing || continued) return;
    setContinuing(true);
    setError("");
    try {
      await onContinue(savedId);
      setContinued(true);
    } catch {
      setError(
        "The host did not confirm the follow-up. Your proposal is still saved in VibeScroll.",
      );
    } finally {
      setContinuing(false);
    }
  }
  const recommendedProjects = compactProjects
    ? suggestions
        .filter(
          (project) =>
            projects.some((item) => item.id === project.id) &&
            (project.fit?.matched ?? project.topics.length) > 0 &&
            !existingPlan(project.id),
        )
        .slice(0, 3)
    : [];
  const recommendationsOnly = recommendedProjects.length > 0;
  const leadingProjects = recommendationsOnly ? recommendedProjects : (compactProjects?.slice(0, 3) ?? []);
  const listedProposals = aiFirst ? (existingProposals ?? []) : [];
  const postRecommendations = recommendationsOnly
    ? recommendedProjects
    : projects.filter((project) => !existingPlan(project.id)).slice(0, 3);
  const moreProjects = compactProjects?.filter((project) => aiFirst
    ? projects.some((candidate) => candidate.id === project.id) &&
      !existingPlan(project.id) && !postRecommendations.some((candidate) => candidate.id === project.id)
    : !leadingProjects.some((candidate) => candidate.id === project.id)
  ) ?? [];
  const filteredMoreProjects = otherQuery.trim()
    ? moreProjects.filter((project) =>
        projectLabel(project.name)
          .toLowerCase()
          .includes(otherQuery.trim().toLowerCase()),
      )
    : moreProjects;
  useImperativeHandle(applyRef, () => ({
    open: revealProjects,
    openPrimary: (keyboard = false) => {
      if (listedProposals[0]) {
        openDiscussion(listedProposals[0], keyboard);
        return;
      }
      const firstProject = postRecommendations[0] ?? moreProjects[0];
      if (firstProject) choose(firstProject.id, keyboard);
      else revealProjects(keyboard);
    },
    closeWorkspace: () => updateOpen(false),
  }));

  function projectTile(project: Project, options?: { primary?: boolean; compactMenu?: boolean }) {
    const existing = existingPlan(project.id);
    const name = projectLabel(project.name);
    const topics = aiFirst && !options?.compactMenu
      ? suggestions.find((suggestion) => suggestion.id === project.id)?.topics
      : undefined;
    const contents = (
      <>
        <ProjectMark name={project.name} repositoryId={showRepositoryIcons ? project.id : undefined} />
        <span className={compact.projectName}>
          <strong>{name}</strong>
          {!!topics?.length && <small>{topics.slice(0, 2).map((topic) => postTopicName(topic)).join(" · ")}</small>}
        </span>
        {aiFirst && (
          options?.primary ? (
            <span className={compact.primaryAction} aria-hidden="true">
              Start plan
              <ArrowRight size={15} />
            </span>
          ) : (
            <span className={compact.rowAction} aria-hidden="true">
              <Plus size={16} />
            </span>
          )
        )}
      </>
    );
    return (
      <li key={project.id}>
        {existing ? (
          <a
            className={options?.compactMenu ? compact.popoverItem : compact.tile}
            href={`/app/${organizationId}/proposals/${existing.id}`}
            aria-describedby={`${editorId}-open-description`}
            onClick={() => setOtherOpen(false)}
          >
            {contents}
          </a>
        ) : (
          <button
            type="button"
            className={options?.compactMenu ? compact.popoverItem : compact.tile}
            aria-describedby={`${editorId}-draft-description`}
            disabled={
              disabled ||
              !projects.some((item) => item.id === project.id) ||
              (aiFirst && locked && !savedId && project.id !== projectId)
            }
            aria-controls={aiFirst ? editorId : undefined}
            aria-haspopup={aiFirst ? (inlineWorkspace ? undefined : "dialog") : undefined}
            onClick={(event) => {
              setOtherOpen(false);
              choose(project.id, event.detail === 0);
            }}
          >
            {contents}
          </button>
        )}
      </li>
    );
  }

  const otherListId = `${uid}-other-projects`;
  const otherProjectsPopover = moreProjects.length > 0 && aiFirst && (
    <div className={compact.otherPopoverWrap} ref={otherPopoverRef}>
      <button
        type="button"
        className={compact.otherTrigger}
        aria-expanded={otherOpen}
        aria-haspopup="true"
        aria-controls={otherListId}
        onClick={() => {
          const next = !otherOpen;
          setOtherOpen(next);
          if (next) onExpandOtherProjects?.();
        }}
      >
        <span>Other projects</span>
        <ChevronDown size={15} className={compact.otherChevron} data-open={otherOpen || undefined} aria-hidden="true" />
      </button>
      <div
        id={otherListId}
        className={compact.otherPopover}
        data-open={otherOpen || undefined}
        data-other-projects-popover
        inert={!otherOpen}
      >
        {moreProjects.length > 4 && (
          <label className={compact.otherSearch}>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="Filter other projects"
              placeholder="Filter projects…"
              value={otherQuery}
              onChange={(event) => setOtherQuery(event.currentTarget.value)}
            />
          </label>
        )}
        <ul className={compact.popoverList}>
          {filteredMoreProjects.map((project) => projectTile(project, { compactMenu: true }))}
        </ul>
        {filteredMoreProjects.length === 0 && (
          <p className={compact.otherEmpty}>No matching projects.</p>
        )}
      </div>
    </div>
  );
  const projectAlternatives = moreProjects.length > 0 && !aiFirst && (
    <details className={compact.disclosure}>
      <summary>
        <Plus size={16} aria-hidden="true" />
        {recommendationsOnly ? "Your other projects" : "More projects"} (
        {moreProjects.length})
      </summary>
      <ul className={compact.list}>
        {moreProjects.map((project) => projectTile(project))}
      </ul>
    </details>
  );
  const inlineActive = aiFirst && inlineWorkspace && open;
  const workspaceBody = chatProposal ? (
    <ProposalArtifactCore
      key={chatProposal.id}
      presentation="reader"
      popup
      localPreview={localPreview}
      proposal={chatProposal}
      enabled={!localPreview}
      readOnly={disabled}
      href={`/app/${organizationId}/proposals/${chatProposal.id}`}
      sourceHref={`/app/${organizationId}/posts/${sourceId}`}
      call={call}
    />
  ) : localPreview ? (
    <p className={compact.inlineLocalHint}>Open your workspace to start a proposal.</p>
  ) : error ? (
    <div className={compact.draftError}>
      <p role="alert">{error}</p>
      <button type="button" className={compact.textAction} onClick={() => void save()}>
        {uncertain ? "Check draft save" : "Retry draft"}
      </button>
    </div>
  ) : (
    <ProposalActivity label="Preparing proposal" />
  );
  return (
    <div
      className={`insight-project-suggestions${aiFirst ? ` ${compact.postProjects}` : ""}`}
      data-project-section={aiFirst || undefined}
    >
      <span id={`${editorId}-open-description`} hidden>Open proposal</span>
      <span id={`${editorId}-draft-description`} hidden>Draft proposal</span>
      {aiFirst &&
        !hideQuickApply &&
        quickActionHost &&
        !disabled &&
        createPortal(
          <button
            type="button"
            className={compact.quickAction}
            data-quick-apply
            aria-label="Apply to a project"
            aria-controls={`${uid}-project-choices`}
            onClick={(event) => revealProjects(event.detail === 0)}
          >
            <FolderInput size={16} aria-hidden="true" />
            Apply
          </button>,
          quickActionHost,
        )}
      {aiFirst && compactProjects ? (
        <>
          <div
            ref={projectChoices}
            id={`${uid}-project-choices`}
            className={compact.projectChoices}
            data-project-shortlist
            data-highlighted={highlighted || undefined}
            hidden={inlineActive || undefined}
          >
            {listedProposals.length > 0 && (
              <section className={compact.sectionGroup} aria-labelledby={`${uid}-proposals`}>
                <div className={compact.sectionBar}>
                  <h3 ref={projectChoicesHeading} tabIndex={-1} id={`${uid}-proposals`}>Proposals</h3>
                </div>
                <ul className={compact.rows}>
                  {listedProposals.map((proposal, index) => {
                    const stage = proposalStage({
                      review: proposal.review,
                      ready: proposalReady(proposal),
                    });
                    const stageText = shortStageLabel[stage] ?? "Draft";
                    const ctaLabel =
                      stage === "review"
                        ? "Review"
                        : stage === "published" || stage === "approved"
                          ? "Open"
                          : "Continue";
                    return (
                      <li key={proposal.id}>
                        <button
                          className={compact.tile}
                          type="button"
                          aria-controls={editorId}
                          aria-haspopup={inlineWorkspace ? undefined : "dialog"}
                          disabled={submitting || uncertain}
                          onClick={(event) => openDiscussion(proposal, event.detail === 0)}
                        >
                          <ProjectMark name={proposal.projectName} repositoryId={showRepositoryIcons ? proposal.projectId : undefined} />
                          <span className={compact.projectName}>
                            <strong>{proposal.title}</strong>
                            <small className={compact.proposalMeta}>
                              <span>{projectLabel(proposal.projectName)}</span>
                              <span aria-hidden="true">·</span>
                              <span className={compact.stagePill} data-stage={stage}>
                                <span aria-hidden="true" />
                                {stageText}
                              </span>
                            </small>
                          </span>
                          {index === 0 ? (
                            <span className={compact.primaryAction} aria-hidden="true">
                              {ctaLabel}
                              <ArrowRight size={15} />
                            </span>
                          ) : (
                            <span className={compact.rowAction} aria-hidden="true">
                              <ArrowRight size={16} />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {(postRecommendations.length > 0 || moreProjects.length > 0) && (
              <section className={compact.sectionGroup} aria-labelledby={`${uid}-recommendations`}>
                <div className={compact.sectionBar}>
                  <h3 ref={listedProposals.length ? undefined : projectChoicesHeading} tabIndex={-1} id={`${uid}-recommendations`}>
                    {recommendationsOnly ? "Recommended projects" : "Apply to a project"}
                  </h3>
                  {otherProjectsPopover}
                </div>
                {postRecommendations.length > 0 && (
                  <ul className={compact.rows}>
                    {postRecommendations.map((project, index) =>
                      projectTile(project, {
                        primary: listedProposals.length === 0 && index === 0,
                      }),
                    )}
                  </ul>
                )}
              </section>
            )}
          </div>
          {inlineActive && (
            <section
              id={editorId}
              className={compact.inlineWorkspace}
              data-inline-proposal-workspace
              aria-label={`${pickedName} proposal workspace`}
            >
              <header className={compact.inlineHeader}>
                <button
                  type="button"
                  className={compact.inlineBack}
                  onClick={() => updateOpen(false)}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Projects
                </button>
                <span className={compact.inlineIdentity}>
                  <ProjectMark
                    name={chatProposal?.projectName ?? pickedProject?.name ?? pickedName}
                    repositoryId={showRepositoryIcons ? chatProposal?.projectId ?? pickedProject?.id : undefined}
                  />
                  <strong>{pickedName}</strong>
                </span>
                {chatProposal && !localPreview && (
                  <a
                    className={compact.inlineFullLink}
                    href={`/app/${organizationId}/proposals/${chatProposal.id}`}
                    aria-label="Open full proposal page"
                    title="Open full proposal page"
                  >
                    <span>Full view</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
              </header>
              <div className={compact.inlineBody}>{workspaceBody}</div>
            </section>
          )}
        </>
      ) : compactProjects ? (
        <div className={compact.projectChoices}>
          {recommendationsOnly && <p className={compact.caption}>Recommended projects</p>}
          <ul className={compact.list}>{leadingProjects.map((project) => projectTile(project))}</ul>
          {projectAlternatives}
        </div>
      ) : (
        <>
          {visibleSuggestions.length > 0 && (
            <>
              <h4>Suggested projects</h4>
              {visibleSuggestions.map((p) => {
                const existing = p.history?.samePost.find(
                  (plan) => plan.current && plan.review !== "rejected",
                );
                return (
                  <div key={p.id}>
                    {existing ? (
                      <a
                        className="project-choice-row"
                        href={`/app/${organizationId}/proposals/${existing.id}`}
                        onClick={onNavigate ? navigate : undefined}
                      >
                        <span>
                          {p.name}
                          <small>{existing.title}</small>
                        </span>
                        <span>
                          Open plan <ArrowRight size={16} aria-hidden="true" />
                        </span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="project-choice-row"
                        disabled={disabled}
                        onClick={() => choose(p.id)}
                      >
                        <span>
                          {p.name}
                          <small>
                            Topic overlap:{" "}
                            {p.topics
                              .map((t) => t.replaceAll("_", " "))
                              .join(", ")}
                          </small>
                        </span>
                        <span>
                          Draft proposal{" "}
                          <ArrowRight size={16} aria-hidden="true" />
                        </span>
                      </button>
                    )}
                    {p.fit && (
                      <ProjectFitBreakdown
                        fit={p.fit}
                        projectName={p.name}
                        history={p.history}
                        priority={p.priority}
                        priorityRevision={p.priorityRevision}
                        proposalBase={`/app/${organizationId}/proposals`}
                        onPriorityChange={
                          !disabled && p.history
                            ? async (priority, expectedRevision) => {
                                const result = await call(
                                  "setProjectPriority",
                                  {
                                    organizationId,
                                    repositoryId: p.id,
                                    priority,
                                    expectedRevision,
                                  },
                                );
                                onPreferencesChange?.();
                                return result;
                              }
                            : undefined
                        }
                      />
                    )}
                  </div>
                );
              })}
            </>
          )}
          {projects.length > 0 ? (
            <button
              type="button"
              className="button"
              disabled={disabled}
              onClick={() => choose(projectId)}
            >
              {visibleSuggestions.length
                ? "Choose another project"
                : "Use in a project"}
            </button>
          ) : (
            <a
              href={`https://scroll.companynerve.com/app/${organizationId}/projects`}
              onClick={onNavigate ? navigate : undefined}
            >
              Connect a project
            </a>
          )}
        </>
      )}
      {aiFirst && !inlineWorkspace && (
        <SettingsPanel
          title={pickedName}
          triggerLabel="Open proposal"
          trigger={false}
          open={open}
          onOpenChange={updateOpen}
          dialogId={editorId}
          variant="proposal-workspace"
          animateEntry={animateEntry}
          leadingAction={(chatProposal || pickedProject) && (
            <ProjectMark name={chatProposal?.projectName ?? pickedProject?.name ?? pickedName}
              repositoryId={showRepositoryIcons ? chatProposal?.projectId ?? pickedProject?.id : undefined} />
          )}
        >
          {open && workspaceBody}
        </SettingsPanel>
      )}
      {!aiFirst && (
        <SettingsPanel
          title="Proposal"
          triggerLabel="Create proposal"
          trigger={false}
          open={open}
          onOpenChange={setOpen}
        >
          <details className="proposal-source-claim">
            <summary>All post insights included</summary>
            <ul>
              {contextInsights.map((item) => (
                <li key={item.id}>
                  <strong>{item.title}</strong>
                  <p>{item.claim}</p>
                </li>
              ))}
            </ul>
          </details>
          {savedId ? (
            <section aria-live="polite">
              <h3>Proposal saved</h3>
              <p>Continue refining it in ChatGPT, Codex or VibeScroll.</p>
              {onContinue && (
                <Button
                  type="button"
                  className="button"
                  disabled={continuing || continued}
                  aria-busy={continuing}
                  onClick={() => {
                    void continueInChat();
                  }}
                >
                  {continued
                    ? "Sent to chat"
                    : continuing
                      ? "Sending…"
                      : "Continue in chat"}
                </Button>
              )}
              {error && <p role="alert">{error}</p>}
              <a
                className="button"
                href={`${onNavigate ? "https://scroll.companynerve.com" : ""}/app/${organizationId}/proposals/${savedId}`}
                onClick={onNavigate ? navigate : undefined}
              >
                Open proposal <ArrowRight size={16} aria-hidden="true" />
              </a>
            </section>
          ) : (
            <form className="proposal-composer" onSubmit={save}>
              {projects.length > 1 && (
                <label htmlFor={`${uid}-project`}>Project</label>
              )}
              {projects.length === 1 ? (
                <p className="muted">{projects[0].name}</p>
              ) : (
                <select
                  id={`${uid}-project`}
                  value={projectId}
                  disabled={locked}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}

              <label htmlFor={`${uid}-title`}>Title</label>
              <input
                id={`${uid}-title`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                required
                disabled={locked}
              />
              <label htmlFor={`${uid}-goal`}>
                What would you like to improve?
              </label>
              <textarea
                id={`${uid}-goal`}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                maxLength={2000}
                required
                disabled={locked}
                rows={4}
              />
              <label htmlFor={`${uid}-change`}>
                Proposed change <span className="muted">Optional</span>
              </label>
              <textarea
                id={`${uid}-change`}
                value={change}
                onChange={(e) => setChange(e.target.value)}
                maxLength={4000}
                disabled={locked}
                rows={4}
              />
              <p className="fine">
                Saves a draft with all post insights. No analysis credits or
                implementation start here.
              </p>
              {error && <p role="alert">{error}</p>}
              <Button
                type="submit"
                className="button"
                aria-busy={submitting}
                disabled={disabled || submitting || !projectId}
              >
                {uncertain ? "Retry save" : "Save proposal"}
              </Button>
            </form>
          )}
        </SettingsPanel>
      )}
    </div>
  );
}
