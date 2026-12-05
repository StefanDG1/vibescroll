"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowUpRight, ChevronRight, FileText, Folder, ListTree, Search, X } from "lucide-react";
import { Button } from "@companynerve/ui";
import { InsightCardControl } from "./insight-card-control";
import { LibrarySkeleton } from "./library-skeleton";
import { ProposalDrilldown } from "./proposal-drilldown";
import { ProposalLink } from "./proposal-link";
import { TopicDiagram } from "./topic-diagram";
import { titleCase } from "@/lib/title-case";
import { topicPath } from "@/lib/topic-tree";
import type { LibraryPlace } from "@/lib/library-place";
import { insightPresentation } from "../../../packages/insights/presentation";
import { openReferenceProposals, proposalDrilldown, type ProposalBadgePage } from "../../../packages/knowledge/proposal-badges";
import styles from "./library-atlas.module.css";

type TopicSelection = {
  id: string;
  name: string;
  categoryKey?: string;
  parentId?: string;
  autoCategory?: boolean;
  collection?: true;
  ideas: number;
  posts: number;
};

function frameTime(ms: number) {
  return `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
}

function InsightRow({
  member,
  organizationId,
  demo,
  badges,
  expanded,
  onToggle,
}: {
  member: any;
  organizationId: string;
  demo: boolean;
  badges: ProposalBadgePage | null;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { insight, reference, title, preview } = member.evidence;
  const presentation = insightPresentation(insight);
  const rowId = useId();
  const [unavailable, setUnavailable] = useState(false);
  const frame = !unavailable && !demo ? preview?.frame : undefined;
  const cue = frame
    ? frame.photoNumber
      ? `Photo ${frame.photoNumber}`
      : frame.timeMs != null ? frameTime(frame.timeMs) : undefined
    : undefined;
  const postHref = demo
    ? `/demo?source=${encodeURIComponent(reference.sourceId)}`
    : `/app/${organizationId}/posts/${encodeURIComponent(reference.sourceId)}#insight=${encodeURIComponent(reference.insightId)}`;
  const related = expanded ? openReferenceProposals(badges, reference) : [];
  return (
    <li className={styles.insightRow} data-selected={expanded || undefined}>
      <InsightCardControl
        title={presentation.title}
        subtitle={preview?.authorName}
        icon={presentation.icon}
        expanded={expanded}
        aria-controls={rowId}
        onClick={onToggle}
        leading={
          <span className={styles.insightPreview} aria-hidden="true">
            {frame ? (
              <>
                <Image
                  src={`/api/evidence/${encodeURIComponent(frame.id)}?inline=true`}
                  alt=""
                  width={72}
                  height={48}
                  unoptimized
                  loading="lazy"
                  onError={() => setUnavailable(true)}
                />
                {cue && <small>{cue}</small>}
              </>
            ) : <FileText size={18} />}
          </span>
        }
      />
      <div id={rowId} className={styles.insightDetails} hidden={!expanded}>
        {expanded && (
          <>
            <p>{insight.claim}</p>
            <div className={styles.evidenceByline}>
              <span>{title}</span>
              {preview?.authorName && (
                preview.creatorKey && !demo ? (
                  <Link prefetch={false} href={`/app/${organizationId}/creators/${encodeURIComponent(preview.creatorKey)}`}>
                    {preview.authorName}
                  </Link>
                ) : <span>{preview.authorName}</span>
              )}
              {cue && <span>{cue}</span>}
            </div>
            <Link prefetch={false} href={postHref} className={styles.textAction}>
              Open in post <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            {related.length > 0 && (
              <div className={styles.related}>
                <h3>Open proposals</h3>
                {related.map((step) => (
                  <ProposalLink key={step.id} step={step} demo={demo} organizationId={organizationId} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </li>
  );
}

function EvidenceList({
  detail,
  organizationId,
  demo,
  badges,
  onMoreEvidence,
  loading,
  error,
  place,
  onRemember,
}: {
  detail: any;
  organizationId: string;
  demo: boolean;
  badges: ProposalBadgePage | null;
  onMoreEvidence: () => void;
  loading: boolean;
  error: string;
  place?: LibraryPlace | null;
  onRemember: (patch: Partial<LibraryPlace>) => void;
}) {
  const members: any[] = detail?.members ?? [];
  const [visible, setVisible] = useState(() => Math.max(5, members.findIndex((member) => member._id === place?.insightId) + 1));
  const [insightId, setInsightId] = useState(place?.insightId);
  const relations: { key: string; explanation: string }[] = (detail?.summaries ?? []).flatMap((summary: any) =>
    (summary.output?.relations ?? []).map((relation: any, index: number) => ({
      key: `${summary.id}:${index}`, explanation: relation.explanation,
    })),
  );
  return (
    <>
      {error && (
        <div className={styles.inlineError}>
          <p role="alert">{error}</p>
          <button type="button" className={styles.textAction} onClick={onMoreEvidence} disabled={loading}>Retry insights</button>
        </div>
      )}
      {loading && !detail && <LibrarySkeleton kind="topics" rows={2} />}
      {detail && members.length > 0 && (
        <ul className={styles.insightList}>
          {members.slice(0, visible).map((member) => (
            <InsightRow
              key={member._id}
              member={member}
              organizationId={organizationId}
              demo={demo}
              badges={badges}
              expanded={insightId === member._id}
              onToggle={() => {
                const next = insightId === member._id ? undefined : member._id;
                setInsightId(next);
                onRemember({ insightId: next });
              }}
            />
          ))}
        </ul>
      )}
      {!loading && !error && detail && !members.length && (
        <p className={styles.muted}>No insights are available here.</p>
      )}
      {loading && detail && <output className={styles.muted}>Loading more insights…</output>}
      {!error && (members.length > visible || detail?.next) && (
        <button type="button" className={styles.textAction} disabled={loading} onClick={() => {
          if (members.length <= visible) onMoreEvidence();
          setVisible((current) => current + 5);
        }}>
          More insights <ArrowDown size={15} aria-hidden="true" />
        </button>
      )}
      {relations.length > 0 && (
        <details className={styles.topicTools}>
          <summary>Related ideas</summary>
          <ul>{relations.map((relation) => <li key={relation.key}>{relation.explanation}</li>)}</ul>
        </details>
      )}
    </>
  );
}

export function LibraryAtlas({
  topics,
  selected,
  detail,
  search,
  onSearch,
  folders,
  onFolders,
  onOpen,
  onMoreTopics,
  onMoreEvidence,
  loading,
  loadingEvidence,
  evidenceError,
  message,
  onRetry,
  organizationId,
  demo,
  badges,
  scopeControl,
  maintenance,
  corrections,
  place,
  onRemember,
}: {
  topics: any;
  selected: TopicSelection | null;
  detail: any;
  search: string;
  onSearch: (value: string) => void;
  folders: boolean;
  onFolders: (value: boolean) => void;
  onOpen: (topic: TopicSelection) => void;
  onMoreTopics: () => void;
  onMoreEvidence: () => void;
  loading: boolean;
  loadingEvidence: boolean;
  evidenceError: string;
  message: string;
  onRetry: () => void;
  organizationId: string;
  demo: boolean;
  badges: ProposalBadgePage | null;
  scopeControl: ReactNode;
  maintenance: ReactNode;
  corrections: ReactNode;
  place?: LibraryPlace | null;
  onRemember: (patch: Partial<LibraryPlace>) => void;
}) {
  const items: TopicSelection[] = topics?.items ?? [];
  const roots = items.filter((topic) => !topic.parentId && topic.autoCategory);
  const defaultFiling = roots.some(({ name }) => name === "Business") ? "Business" : "Personal";
  const filing = place?.filing ?? defaultFiling;
  const [topicProposals, setTopicProposals] = useState<{ id: string; scope: string; origin: HTMLButtonElement }>();
  const path = selected ? topicPath(items, selected.id) : [];
  const activeTopic = path.at(-1);
  const topicDisplayName = activeTopic && titleCase(activeTopic.name);
  const pane = useRef<HTMLElement>(null);
  const topicNavigation = useRef<HTMLElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const visibleProposals = activeTopic && proposalDrilldown(badges, { topicId: activeTopic.id });
  const scopeIdentity = JSON.stringify([organizationId, topics?.scope, badges?.scope, search]);

  function chooseTopic(topic: TopicSelection) {
    onOpen(topic);
    if (!topic.autoCategory && !topic.collection && matchMedia("(max-width: 760px)").matches) {
      requestAnimationFrame(() => {
        pane.current?.scrollIntoView({ block: "start" });
        pane.current?.querySelector("h2")?.focus({ preventScroll: true });
      });
    }
  }

  return (
    <section className={styles.atlas} aria-label="Knowledge topics">
      <div className={styles.toolbar}>
        <div className={styles.find}>
          <Search size={16} aria-hidden="true" />
          <input ref={searchField} aria-label="Find a topic" value={search} placeholder="Find a topic" maxLength={120} onChange={(event) => onSearch(event.target.value)} />
          {search && <button type="button" aria-label="Clear topic search" onClick={() => {
            onSearch("");
            searchField.current?.focus();
          }}><X size={17} aria-hidden="true" /></button>}
        </div>
        <fieldset className={styles.viewSwitch} aria-label="Topic view">
          <button type="button" aria-pressed={!folders} onClick={() => onFolders(false)}><ListTree size={16} aria-hidden="true" /> Tree</button>
          <button type="button" aria-pressed={folders} onClick={() => onFolders(true)}><Folder size={16} aria-hidden="true" /> Folders</button>
        </fieldset>
        {scopeControl}
      </div>
      {topics?.mode === "snapshot" && <p className={styles.snapshotNote}>{topics.coverage}</p>}
      <div className={styles.columns}>
        <section ref={topicNavigation} className={styles.navigation} aria-labelledby="knowledge-topics-heading" aria-busy={loading}>
          <div className={styles.navigationHeader}>
            <h2 id="knowledge-topics-heading">Topics</h2>
            {roots.length > 1 && (
              <fieldset className={styles.filing} aria-label="Filing categories">
                {(["Personal", "Business"] as const).map((name) => {
                  const root = roots.find((topic) => topic.name === name);
                  return root && (
                    <button key={root.id} type="button" aria-pressed={filing === name} onClick={() => {
                      onOpen(root);
                      onRemember({ filing: name, topicId: root.id, insightId: undefined, closedTopicId: undefined });
                    }}>{name}</button>
                  );
                })}
              </fieldset>
            )}
          </div>
          {message && (
            <div className={styles.inlineError}>
              <p role="alert">{message}</p>
              <button type="button" className={styles.textAction} onClick={onRetry} disabled={loading}>Retry topics</button>
            </div>
          )}
          {loading && (items.length ? <output className={styles.muted}>{search ? "Searching topics…" : "Updating topics…"}</output> : <LibrarySkeleton kind="topics" rows={3} />)}
          {!loading && !message && !items.length && (
            <p className={styles.muted}>{search ? "No topics match this search." : "Topics appear when saved posts have related insights."}</p>
          )}
          <TopicDiagram topics={items} selectedId={activeTopic?.id} representation={folders ? "folders" : "tree"} filing={filing} onOpen={chooseTopic} />
          {topics?.next && search.trim() && !message && (
            <button type="button" className={styles.textAction} disabled={loading} onClick={onMoreTopics}>More matches</button>
          )}
          {maintenance}
        </section>
        <section ref={pane} className={styles.reader} aria-label="Topic insights" aria-busy={loadingEvidence}>
          {activeTopic && (
            <button type="button" className={styles.backToTopics} onClick={() => {
              const target = topicNavigation.current?.querySelector<HTMLElement>("[aria-selected=true], [aria-current=true]") ?? searchField.current;
              target?.focus({ preventScroll: true });
              topicNavigation.current?.scrollIntoView({ block: "start" });
            }}>
              <ArrowLeft size={16} aria-hidden="true" /> Topics
            </button>
          )}
          {activeTopic ? (
            <>
              {path.length > 1 && (
                <p className={styles.crumbs} aria-label="Topic path">
                  {path.slice(0, -1).map(({ id, name }) => <span key={id}>{titleCase(name)} <ChevronRight size={13} aria-hidden="true" /></span>)}
                </p>
              )}
              <div className={styles.readerHeader}>
                <h2 tabIndex={-1}>{topicDisplayName}</h2>
                {corrections}
              </div>
              {activeTopic.autoCategory || activeTopic.collection ? (
                <p className={styles.muted}>Choose a topic in this folder to see its insights.</p>
              ) : (
                <EvidenceList
                  key={activeTopic.id}
                  detail={detail}
                  organizationId={organizationId}
                  demo={demo}
                  badges={badges}
                  onMoreEvidence={onMoreEvidence}
                  loading={loadingEvidence}
                  error={evidenceError}
                  place={place}
                  onRemember={onRemember}
                />
              )}
              <div className={styles.topicActions}>
                <Button asChild variant="outline">
                  <Link href={
                    demo
                      ? "/demo?view=posts"
                      : `/app/${organizationId}/posts?${activeTopic.categoryKey ? new URLSearchParams({ category: activeTopic.categoryKey }) : new URLSearchParams({ q: activeTopic.name })}`
                  } prefetch={false}>
                    View related posts <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </Button>
                {!!visibleProposals?.length && (
                  <button type="button" className={styles.textAction} aria-haspopup="dialog" onClick={(event) =>
                    setTopicProposals({ id: activeTopic.id, scope: scopeIdentity, origin: event.currentTarget })
                  }>
                    {visibleProposals.length} open {visibleProposals.length === 1 ? "proposal" : "proposals"}
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <h2>Topic insights</h2>
              {evidenceError
                ? <p className={styles.inlineError} role="alert">{evidenceError}</p>
                : <p className={styles.muted}>Choose a topic to see its insights and open the posts they came from.</p>}
            </>
          )}
        </section>
      </div>
      {activeTopic && visibleProposals && visibleProposals.length > 0 &&
        topicProposals?.id === activeTopic.id && topicProposals?.scope === scopeIdentity && !message && (
          <ProposalDrilldown
            key={scopeIdentity + activeTopic.id}
            title={topicDisplayName!}
            items={visibleProposals}
            topics={items}
            demo={demo}
            organizationId={organizationId}
            origin={topicProposals.origin}
            onClose={() => setTopicProposals(undefined)}
          />
        )}
    </section>
  );
}
