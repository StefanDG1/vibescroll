"use client";
import { ProjectMark } from "./project-mark";
import { projectLabel } from "../lib/home-feed";
import compact from "./compact-projects.module.css";
import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FolderInput,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@companynerve/ui";
import { SettingsPanel } from "./settings-panel";
import { ProposalArtifactCore } from "./assistant-elements/proposal-artifact-core";
import { ProposalChatComposer } from "./assistant-elements/proposal-chat-composer";
import type { FeedProposal } from "../lib/home-feed";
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
export type ApplyToPost = { open: () => void };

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
  quickActionHost,
  quickActionOnly = false,
  applyRef,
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
  quickActionHost?: HTMLSpanElement | null;
  quickActionOnly?: boolean;
  applyRef?: Ref<ApplyToPost>;
}) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [choosingProject, setChoosingProject] = useState(false);
  const [projectQuery, setProjectQuery] = useState("");
  const [projectId, setProjectId] = useState(
    suggestions[0]?.id ?? projects[0]?.id ?? "",
  );
  const contextInsights = insights ?? [insight];
  const [title, setTitle] = useState(
    (sourceTitle ?? insight.title).slice(0, 160),
  );
  const [customGoal, setGoal] = useState(initialGoal);
  const [directions, setDirections] = useState(() => new Map<string, string>());
  const goal = aiFirst ? (directions.get(projectId) ?? initialGoal) : customGoal;
  const [change, setChange] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [savedId, setSavedId] = useState<string>();
  const [chatProposal, setChatProposal] = useState<FeedProposal>();
  const [confirmedDraftId, setConfirmedDraftId] = useState<string>();
  const pickedProject = projects.find((project) => project.id === projectId);
  const pickedName = projectLabel(
    chatProposal?.projectName ?? pickedProject?.name ?? "your project",
  );
  const [continuing, setContinuing] = useState(false);
  const [continued, setContinued] = useState(false);
  const pending = useRef<SaveInput | null>(null);
  const flight = useRef(false);
  const projectPicker = useRef<HTMLDivElement>(null);
  const draftContext = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const inlineEditor = useRef<HTMLElement>(null);
  const editorId = `${uid}-proposal-editor`;
  const locked = submitting || uncertain || !!savedId;
  const prepareInPost = aiFirst && !localPreview && !!compactProjects;
  useEffect(() => {
    if (!aiFirst || !open) return;
    const frame = requestAnimationFrame(() => {
      inlineEditor.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
      (choosingProject ? projectPicker : draftContext).current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [aiFirst, open, choosingProject, savedId]);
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
  function choose(id: string) {
    if (flight.current || (uncertain && id !== projectId)) return;
    if (id !== projectId) setError("");
    if (aiFirst && savedId && id !== projectId) {
      setChatProposal(undefined);
      setSavedId(undefined);
      pending.current = null;
    }
    if (!locked || (aiFirst && savedId)) setProjectId(id);
    setChoosingProject(false);
    setOpen(true);
    if (prepareInPost) {
      const selectedProject = projects.find((project) => project.id === id);
      if (selectedProject) void save(undefined, selectedProject);
    }
  }
  function openDiscussion(proposal: FeedProposal) {
    if (flight.current || (uncertain && !savedId)) return;
    if (savedId !== proposal.id) {
      setProjectId(proposal.projectId);
      setChatProposal(proposal);
      setSavedId(proposal.id);
      setGoal(initialGoal);
      setError("");
      pending.current = null;
    }
    setChoosingProject(false);
    setOpen(true);
  }
  async function save(event?: React.FormEvent, selectedProject = pickedProject) {
    event?.preventDefault();
    const selectedId = selectedProject?.id ?? projectId;
    if (flight.current || disabled || (savedId && selectedId === projectId)) return;
    const selectedGoal = aiFirst ? (directions.get(selectedId) ?? initialGoal) : goal;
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
        setConfirmedDraftId(result.proposalId);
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
  const projectsWithProposals = aiFirst
    ? (compactProjects ?? []).filter((project) => existingPlan(project.id))
    : [];
  const recommendationsOnly =
    !projectsWithProposals.length && recommendedProjects.length > 0;
  const leadingProjects = projectsWithProposals.length
    ? [...projectsWithProposals, ...recommendedProjects].slice(0, 3)
    : recommendationsOnly
      ? recommendedProjects
      : (compactProjects?.slice(0, 3) ?? []);
  const moreProjects =
    compactProjects?.filter(
      (project) => !leadingProjects.some((item) => item.id === project.id),
    ) ?? [];
  const otherProposals =
    aiFirst && compactProjects
      ? (existingProposals ?? []).filter(
          (proposal) =>
            !compactProjects.some(
              (project) => existingPlan(project.id)?.id === proposal.id,
            ),
        )
      : [];
  const pickerProjects = [...leadingProjects, ...moreProjects].filter(
    (project) => projects.some((item) => item.id === project.id),
  );
  const matchingProjects = pickerProjects.filter((project) =>
    `${projectLabel(project.name)} ${project.name}`
      .toLowerCase()
      .includes(projectQuery.trim().toLowerCase()),
  );
  function proposalForProject(id: string) {
    if (chatProposal?.projectId === id) return chatProposal;
    const existing = existingPlan(id);
    return existingProposals?.find((proposal) => proposal.id === existing?.id);
  }
  function pickProject(id: string) {
    const proposal = proposalForProject(id);
    if (proposal) openDiscussion(proposal);
    else choose(id);
  }
  function showProjectPicker(selectOnlyProject = true) {
    if (flight.current) return;
    if (!open && typeof document !== "undefined" && document.activeElement instanceof HTMLElement)
      opener.current = document.activeElement;
    if (selectOnlyProject && !uncertain && pickerProjects.length === 1) {
      const { id } = pickerProjects[0];
      if (!existingPlan(id) || proposalForProject(id)) {
        pickProject(id);
        return;
      }
    }
    setProjectQuery("");
    setChoosingProject(!uncertain);
    setOpen(true);
  }
  useImperativeHandle(applyRef, () => ({
    open() {
      if (disabled) return;
      if (open) inlineEditor.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
      else showProjectPicker(false);
    },
  }));
  function closeInlineEditor() {
    setOpen(false);
    requestAnimationFrame(() => {
      const previous = opener.current;
      const trigger = previous?.isConnected && !previous.closest("[hidden]")
        ? previous
        : quickActionHost?.querySelector("button");
      trigger?.focus({ preventScroll: true });
    });
  }

  function projectTile(project: Project) {
    const existing = existingPlan(project.id);
    const discussion = aiFirst && proposalForProject(project.id);
    const name = projectLabel(project.name);
    const status = aiFirst && existing
      ? existing.id === confirmedDraftId ? "Draft saved" : "Proposal on this post"
      : "";
    const contents = (
      <>
        <ProjectMark name={project.name} />
        <span className={compact.projectName}>
          <strong>{name}</strong>
          {status && <small>{status}</small>}
        </span>
        {aiFirst && (
          <ArrowRight
            className={compact.tileArrow}
            size={16}
            aria-hidden="true"
          />
        )}
      </>
    );
    return (
      <li key={project.id}>
        {discussion ? (
          <button
            type="button"
            className={compact.tile}
            aria-describedby={`${editorId}-open-description`}
            aria-controls={editorId}
            onClick={(event) => {
              if (!open) opener.current = event?.currentTarget ?? null;
              openDiscussion(discussion);
            }}
          >
            {contents}
          </button>
        ) : existing ? (
          <a
            className={compact.tile}
            href={`/app/${organizationId}/proposals/${existing.id}`}
            aria-describedby={`${editorId}-open-description`}
          >
            {contents}
          </a>
        ) : (
          <button
            type="button"
            className={compact.tile}
            aria-describedby={`${editorId}-draft-description`}
            disabled={
              disabled ||
              !projects.some((item) => item.id === project.id) ||
              (aiFirst && locked && !savedId && project.id !== projectId)
            }
            aria-controls={aiFirst ? editorId : undefined}
            onClick={(event) => {
              if (!open && aiFirst) opener.current = event?.currentTarget ?? null;
              choose(project.id);
            }}
          >
            {contents}
          </button>
        )}
      </li>
    );
  }

  const projectAlternatives = moreProjects.length > 0 && (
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
  const proposalHistory = otherProposals.length > 0 && (
    <details className={compact.disclosure}>
      <summary>Proposal history ({otherProposals.length})</summary>
      <ul className={compact.history}>
        {otherProposals.map((proposal) => (
          <li key={proposal.id}>
            <button
              type="button"
              className={compact.tile}
              aria-controls={editorId}
              onClick={() => openDiscussion(proposal)}
            >
              {proposal.title}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
  return (
    <div
      className={`insight-project-suggestions${aiFirst ? ` ${compact.postProjects}` : ""}`}
      data-project-section={aiFirst || undefined}
    >
      <span id={`${editorId}-open-description`} hidden>Open proposal</span>
      <span id={`${editorId}-draft-description`} hidden>Draft proposal</span>
      {aiFirst &&
        quickActionHost &&
        !disabled &&
        createPortal(
          <button
            type="button"
            className={compact.quickAction}
            data-quick-apply
            aria-label="Apply to a project"
            aria-expanded={open}
            aria-controls={editorId}
            onClick={() => open ? closeInlineEditor() : showProjectPicker()}
          >
            <FolderInput size={16} aria-hidden="true" />
            Apply
          </button>,
          quickActionHost,
        )}
      {quickActionOnly ? null : compactProjects ? (
        <div className={compact.projectChoices} data-project-shortlist hidden={aiFirst && open}>
          {recommendationsOnly && !aiFirst && (
            <p className={compact.caption}>Recommended projects</p>
          )}
          <ul
            className={aiFirst ? compact.rows : compact.list}
            aria-label={
              recommendationsOnly ? "Recommended projects" : "Your projects"
            }
          >
            {leadingProjects.map((project) => projectTile(project))}
          </ul>
          {aiFirst
            ? !disabled &&
              moreProjects.length > 0 && (
                <button
                  type="button"
                  className={compact.textAction}
                  aria-controls={editorId}
                  onClick={() => showProjectPicker(false)}
                >
                  All projects <ArrowRight size={14} aria-hidden="true" />
                </button>
              )
            : projectAlternatives}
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
      {aiFirst && (
        <section
          id={editorId}
          ref={inlineEditor}
          className={compact.inlineEditor}
          data-inline-proposal
          aria-labelledby={`${editorId}-title`}
          hidden={!open}
        >
          {open && <>
          <div className={compact.inlineHeading}>
            {!choosingProject && pickerProjects.length > 1 && !submitting && !uncertain && (
              <button type="button" className={compact.inlineIcon} aria-label="Change project"
                onClick={() => showProjectPicker(false)}>
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
            )}
            <h3 id={`${editorId}-title`}>
              {choosingProject ? "Choose a project" : chatProposal ? "Proposal" : `Draft for ${pickedName}`}
            </h3>
            <button type="button" className={compact.inlineIcon} aria-label="Close proposal" onClick={closeInlineEditor}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {choosingProject ? (
            <div className={compact.picker} ref={projectPicker} tabIndex={-1}>
              {pickerProjects.length > 6 && (
                <input
                  type="search"
                  aria-label="Find a project"
                  placeholder="Find a project"
                  value={projectQuery}
                  onChange={(event) => setProjectQuery(event.target.value)}
                />
              )}
              {matchingProjects.length > 0 ? (
                <ul className={compact.rows} aria-label="Projects">
                  {matchingProjects.map((project) => projectTile(project))}
                </ul>
              ) : prepareInPost ? (
                <>
                  <p>{insight.claim}</p>
                  {error && <p role="alert">{error}</p>}
                  <ProposalChatComposer
                    readOnly
                    value=""
                    onChange={() => {}}
                    placeholder=""
                    status={error ? undefined : "Connecting this post to the project…"}
                    action={{
                      label: error ? "Try again" : "Generate proposal",
                      run: () => void save(),
                      busy: submitting,
                      disabled: !error || disabled,
                    }}
                  />
                </>
              ) : (
                <p>No matching projects.</p>
              )}
            </div>
          ) : (
            <div
              className={compact.popupContent}
              ref={draftContext}
              tabIndex={-1}
            >
              {chatProposal ? (
                <ProposalArtifactCore
                  key={chatProposal.id}
                  presentation="reader"
                  popup
                  draftConfirmed={chatProposal.id === confirmedDraftId}
                  localPreview={localPreview}
                  proposal={chatProposal}
                  proposalDescription={insight.claim}
                  enabled={open && !localPreview}
                  readOnly={disabled}
                  href={`/app/${organizationId}/proposals/${chatProposal.id}`}
                  sourceHref={`/app/${organizationId}/posts/${sourceId}`}
                  call={call}
                />
              ) : (
                <>
                  <details className={compact.evidence}>
                    <summary>
                      <span>
                        <small>
                          {contextInsights.length === 1
                            ? "1 insight from this post"
                            : `${contextInsights.length} insights from this post`}
                        </small>
                        <strong>{insight.title}</strong>
                      </span>
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <ul>
                      {contextInsights.map((item) => (
                        <li key={item.id}>
                          {item.title && <strong>{item.title}</strong>}
                          <p>{item.claim}</p>
                        </li>
                      ))}
                    </ul>
                  </details>
                  <form className={compact.assistantForm} onSubmit={save}>
                    <label htmlFor={`${uid}-direction`}>
                      What should change? <small>Optional</small>
                    </label>
                    <textarea
                      id={`${uid}-direction`}
                      value={goal}
                      onChange={(event) => {
                        const value = event.target.value;
                        setDirections((previous) => new Map(previous).set(projectId, value));
                      }}
                      maxLength={2000}
                      disabled={locked}
                      rows={2}
                      placeholder="Describe the outcome you want"
                    />
                    {error && <p role="alert">{error}</p>}
                    <div className={compact.draftActions}>
                      <small>
                        {localPreview
                          ? "Saves on this computer."
                          : "Free to save. Review the credit estimate next."}
                      </small>
                      <Button
                        type="submit"
                        aria-busy={submitting}
                        disabled={disabled || submitting || !pickedProject}
                      >
                        {uncertain
                          ? "Check draft save"
                          : submitting
                            ? "Saving draft…"
                            : "Save draft"}
                      </Button>
                    </div>
                  </form>
                </>
              )}
            </div>
          )}
          </>}
        </section>
      )}
      {aiFirst && proposalHistory}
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
