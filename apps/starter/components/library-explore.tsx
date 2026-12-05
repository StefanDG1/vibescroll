"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { LibraryAtlas } from "./library-atlas";
import { ChoiceSelect } from "./choice-select";
import { libraryDemoMembers, demoProposalBadges } from "@/lib/library-demo";
import { libraryPlaceKey, restoredLibraryPlace, type LibraryPlace } from "@/lib/library-place";
import { boundTopicHierarchy, topicPath } from "@/lib/topic-tree";
import { titleCase } from "@/lib/title-case";
import { appendProposalBadges, type ProposalBadgePage } from "../../../packages/knowledge/proposal-badges";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import styles from "./library-atlas.module.css";

type TopicPage = Omit<FunctionReturnType<typeof api.knowledgeExplore.topics>, "items"> & {
  items: Topic[];
  mode?: "snapshot";
  suggestedTopicId?: string;
};
type Topic = {
  id: string;
  name: string;
  parentId?: string;
  ideas: number;
  posts: number;
  aliases?: string[];
  autoCategory?: boolean;
  collection?: true;
};
type Load = (operation: string, args: any) => Promise<any>;

const scopeNames: Record<string, string> = {
  personal: "Private library",
  business: "Business library",
  connected: "Connected spaces",
  workspace: "This workspace",
};

const fixture: TopicPage = {
  items: [
    { id: "demo-topic", name: "Business", autoCategory: true, ideas: 0, posts: 0 },
    { id: "demo-guidance", name: "Product", autoCategory: true, parentId: "demo-topic", ideas: 0, posts: 0 },
    { id: "demo-evidence", name: "Marketing", autoCategory: true, parentId: "demo-topic", ideas: 0, posts: 0 },
    { id: "demo-next", name: "Customer experience", parentId: "demo-guidance", ideas: 6, posts: 6 },
    { id: "demo-control", name: "Pricing", parentId: "demo-guidance", ideas: 2, posts: 2 },
    { id: "demo-outcomes", name: "Content strategy", parentId: "demo-evidence", ideas: 2, posts: 2 },
    { id: "demo-content-workshops", name: "Content strategy", parentId: "demo-evidence", aliases: ["Community workshops"], ideas: 1, posts: 1 },
    { id: "demo-stories", name: "Customer stories", parentId: "demo-outcomes", ideas: 2, posts: 2 },
    { id: "demo-story-permissions", name: "Permission and review for customer examples", parentId: "demo-stories", ideas: 1, posts: 1 },
  ],
  next: null,
  scope: "workspace",
  scopes: ["workspace"],
  coverage: "Sample topics",
};

const demoMembers: Record<string, number[]> = {
  "demo-next": [0, 1, 2, 3, 4, 5],
  "demo-control": [1, 3],
  "demo-outcomes": [2, 5],
  "demo-content-workshops": [0],
  "demo-stories": [2, 3],
  "demo-story-permissions": [3],
};

function demoDetail(topic: Topic) {
  return {
    topic: { name: topic.name, aliases: [], layoutVersion: 0 },
    members: (demoMembers[topic.id] ?? []).map((index) => libraryDemoMembers[index]),
    summaries: [],
    next: null,
  };
}

class KnowledgeReadError extends Error {
  constructor(message: string, readonly accessLost: boolean) {
    super(message);
  }
}

async function readKnowledge(operation: string, args: any, signal?: AbortSignal) {
  const response = await fetch("/api/product", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ operation, args }),
    signal,
  });
  const data = response.headers.get("content-type")?.includes("application/json") ? await response.json() : null;
  if (!response.ok || response.redirected || !data)
    throw new KnowledgeReadError(
      data?.error ?? "Knowledge is temporarily unavailable.",
      response.redirected || [401, 403, 404].includes(response.status) ||
        ["FORBIDDEN", "REAUTH_REQUIRED"].includes(data?.code),
    );
  return data.result;
}

export function LibraryExplore({
  organizationId,
  demo = false,
  enabled = true,
  readOnly = true,
  call,
  load,
}: {
  organizationId: string;
  demo?: boolean;
  enabled?: boolean;
  readOnly?: boolean;
  call?: Load;
  load?: Load;
}) {
  const [scope, setScope] = useState("");
  const [search, setSearch] = useState("");
  const [folders, setFolders] = useState(false);
  const [topicPage, setTopicPage] = useState<TopicPage | null>(null);
  const [selected, setSelected] = useState<Topic | null>(demo ? fixture.items[3] : null);
  const [detail, setDetail] = useState<any>(demo ? demoDetail(fixture.items[3]) : null);
  const [badges, setBadges] = useState<ProposalBadgePage | null>(demo ? demoProposalBadges() : null);
  const [loading, setLoading] = useState(!demo);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [evidenceError, setEvidenceError] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [place, setPlace] = useState<LibraryPlace | null>(null);
  const indexRequest = useRef<AbortController | null>(null);
  const evidenceRequest = useRef<AbortController | null>(null);
  const restored = useRef("");
  const query = search.trim();
  const args = { organizationId, scope: scope || undefined };

  const demoTopicIds = demo && query
    ? new Set(fixture.items
        .filter(({ name, aliases }) => [name, ...(aliases ?? [])].some((text) => text.toLocaleLowerCase().includes(query.toLocaleLowerCase())))
        .flatMap(({ id }) => topicPath(fixture.items, id).map((topic) => topic.id)))
    : undefined;
  const topics = demo
    ? { ...fixture, items: demoTopicIds ? fixture.items.filter(({ id }) => demoTopicIds.has(id)) : fixture.items }
    : topicPage;

  function read(operation: string, values: any, signal: AbortSignal) {
    return load ? load(operation, values) : readKnowledge(operation, values, signal);
  }

  function clearAccess() {
    indexRequest.current?.abort();
    evidenceRequest.current?.abort();
    setTopicPage(null);
    setSelected(null);
    setDetail(null);
    setBadges(null);
    setLoading(false);
    setLoadingEvidence(false);
    setEvidenceError("");
    setPlace(null);
    restored.current = "";
  }

  async function loadBadges(controller: AbortController) {
    try {
      let joined: ProposalBadgePage | null = null;
      for (let index = 0; index < 3 && !controller.signal.aborted; index++) {
        const page = await read("exploreProposalBadges", { ...args, cursor: joined?.next ?? undefined }, controller.signal);
        if (controller.signal.aborted) return;
        joined = appendProposalBadges(joined, page);
        setBadges(joined);
        if (!joined.next) return;
      }
    } catch (issue) {
      if (controller.signal.aborted) return;
      setBadges(null);
      if (issue instanceof KnowledgeReadError && issue.accessLost) {
        clearAccess();
        setError(issue.message);
      }
    }
  }

  async function refreshTopics(cursor?: string) {
    if (demo || !enabled) return;
    indexRequest.current?.abort();
    const controller = new AbortController();
    indexRequest.current = controller;
    setLoading(true);
    setError("");
    if (!cursor) setBadges(null);
    try {
      const readPage = (after?: string) =>
        read("exploreTopics", { ...args, search: query || undefined, cursor: after }, controller.signal) as Promise<TopicPage>;
      const page = await readPage(cursor);
      if (controller.signal.aborted) return;
      setTopicPage((previous) => ({
        ...page,
        items: cursor && previous?.scope === page.scope ? boundTopicHierarchy([...previous.items, ...page.items]) : page.items,
      }));
      if (!cursor) {
        if (selected && query && !page.items.some(({ id }) => id === selected.id)) {
          evidenceRequest.current?.abort();
          setLoadingEvidence(false);
          setEvidenceError("");
          setSelected(null);
          setDetail(null);
        } else if (selected && !selected.autoCategory && !selected.collection) {
          void openEvidence(selected, undefined, true);
        }
        if (page.mode !== "snapshot") void loadBadges(controller);
      }
      if (!cursor && !query && page.next && page.items.filter((topic) => !topic.autoCategory).length < 15) {
        // A single quiet prefetch fills short branches. The text finder reaches later topics.
        void readPage(page.next).then((nextPage) => {
          if (controller.signal.aborted) return;
          setTopicPage((previous) => previous?.next === page.next && previous.scope === nextPage.scope
            ? { ...nextPage, items: boundTopicHierarchy([...previous.items, ...nextPage.items]) }
            : previous);
        }).catch((issue) => {
          if (!controller.signal.aborted && issue instanceof KnowledgeReadError && issue.accessLost) {
            clearAccess();
            setError(issue.message);
          }
        });
      }
    } catch (issue) {
      if (controller.signal.aborted) return;
      if (issue instanceof KnowledgeReadError && issue.accessLost) clearAccess();
      setError(issue instanceof Error ? issue.message : "Could not load topics.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  async function openEvidence(topic: Topic, cursor?: string, revalidate = false) {
    evidenceRequest.current?.abort();
    setEvidenceError("");
    setMutationError("");
    if (!revalidate) setSelected(topic);
    if (!cursor && !revalidate) setDetail(null);
    if (topic.autoCategory || topic.collection || !enabled) {
      setLoadingEvidence(false);
      return;
    }
    if (demo) {
      setDetail(demoDetail(topic));
      setLoadingEvidence(false);
      return;
    }
    const controller = new AbortController();
    evidenceRequest.current = controller;
    setLoadingEvidence(true);
    try {
      const result = await read("exploreDetail", { ...args, topicId: topic.id, cursor }, controller.signal);
      if (controller.signal.aborted) return;
      setDetail((previous: any) => cursor && previous ? {
        ...result,
        topic: result.topic ?? previous.topic,
        members: [...new Map([...previous.members, ...result.members].map((member: any) => [member._id, member])).values()],
        summaries: [...new Map([...previous.summaries, ...result.summaries].map((summary: any) => [summary.id, summary])).values()],
      } : result);
    } catch (issue) {
      if (controller.signal.aborted) return;
      if (issue instanceof KnowledgeReadError && issue.accessLost) {
        setDetail(null);
        setSelected(null);
        setBadges(null);
      }
      setEvidenceError(issue instanceof Error ? issue.message : "Could not load insights.");
    } finally {
      if (!controller.signal.aborted) setLoadingEvidence(false);
    }
  }

  const refresh = useEffectEvent(() => void refreshTopics());
  useEffect(() => {
    if (!enabled || demo) return;
    let last = 0;
    const onVisible = () => {
      if (document.hidden || Date.now() - last < 1800) return;
      last = Date.now();
      refresh();
    };
    const timer = setTimeout(onVisible, query ? 200 : 0);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      // oxlint-disable-next-line react-hooks/exhaustive-deps -- Cancel the request for the previous filter without touching a DOM ref.
      indexRequest.current?.abort();
      // oxlint-disable-next-line react-hooks/exhaustive-deps -- Invalidate the previous scope's evidence response.
      evidenceRequest.current?.abort();
    };
  }, [demo, enabled, organizationId, scope, query]);

  const restore = useEffectEvent((topic: Topic) => void openEvidence(topic));
  useEffect(() => {
    if (!topicPage || loading || query) return;
    const key = libraryPlaceKey(organizationId, topicPage.scope);
    if (restored.current === key) return;
    restored.current = key;
    try {
      const current = restoredLibraryPlace(localStorage.getItem(key), topicPage.items);
      // oxlint-disable-next-line react/set-state-in-effect -- Restore the scoped view preference only after the authorized topics arrive.
      setPlace(current);
      setFolders(current.representation === "folders");
      const topic = topicPage.items.find(({ id }) => id === (current.topicId ?? topicPage.suggestedTopicId));
      if (topic) restore(topic);
    } catch {
      // The tree remains usable in browsers without storage.
    }
  }, [topicPage, loading, query, organizationId]);

  function remember(patch: Partial<LibraryPlace>) {
    setPlace((previous) => {
      const next: LibraryPlace = { ...previous, representation: folders ? "folders" : "tree", ...patch };
      if (topics && !query) {
        try {
          localStorage.setItem(libraryPlaceKey(organizationId, topics.scope), JSON.stringify(next));
        } catch {
          // A workspace can still be browsed with a temporary preference.
        }
      }
      return next;
    });
  }

  async function organize(operation: string, values: unknown) {
    if (!call) return;
    setSaving(true);
    setMutationError("");
    try {
      await call(operation, values);
      await refreshTopics();
    } catch (issue) {
      setMutationError(issue instanceof Error ? issue.message : "Could not save topic filing.");
    } finally {
      setSaving(false);
    }
  }

  const unfiled = !readOnly && !demo && !query
    ? (topics?.items ?? []).filter((topic) => !topic.parentId && !topic.autoCategory).slice(0, 20)
    : [];
  const scopeOptions = topics?.scopes ?? [];
  return (
    <LibraryAtlas
      topics={topics}
      selected={selected}
      detail={detail}
      search={search}
      onSearch={(value) => {
        setSearch(value);
        if (!demo && value.trim() !== query) setLoading(true);
      }}
      folders={folders}
      onFolders={(value) => {
        setFolders(value);
        remember({ representation: value ? "folders" : "tree" });
      }}
      onOpen={(topic) => {
        remember({ topicId: topic.id, closedTopicId: undefined, insightId: undefined });
        void openEvidence(topic);
      }}
      place={place}
      onRemember={remember}
      onMoreTopics={() => { if (topics?.next) void refreshTopics(topics.next); }}
      onMoreEvidence={() => { if (selected) void openEvidence(selected, detail?.next ?? undefined); }}
      loading={loading}
      loadingEvidence={loadingEvidence}
      evidenceError={evidenceError}
      message={error}
      onRetry={() => void refreshTopics()}
      organizationId={organizationId}
      demo={demo}
      badges={badges}
      scopeControl={scopeOptions.length > 1 ? (
        <ChoiceSelect
          aria-label="Library access scope"
          value={scope || topics?.scope || ""}
          onValueChange={(value) => {
            if (value === (scope || topics?.scope)) return;
            clearAccess();
            setError("");
            setSearch("");
            setLoading(true);
            setScope(value);
          }}
        >
          {scopeOptions.map((option) => <option key={option} value={option}>{scopeNames[option] ?? option}</option>)}
        </ChoiceSelect>
      ) : null}
      maintenance={unfiled.length > 0 && (
        <details className={styles.topicTools}>
          <summary>Unfiled topics</summary>
          <p>File {unfiled.length} {unfiled.length === 1 ? "topic" : "topics"} from this view.</p>
          <button type="button" className={styles.textAction} disabled={saving} onClick={() => void organize("autoOrganizeExploreTopics", {
            organizationId,
            topicIds: unfiled.map(({ id }) => id),
          })}>File automatically</button>
          {mutationError && <p role="alert">{mutationError}</p>}
        </details>
      )}
      corrections={selected && detail?.topic && !readOnly && !demo && (
        <details className={styles.topicTools}>
          <summary>Move topic</summary>
          <form
            key={`${selected.id}:${detail.topic.layoutVersion}`}
            className="form-grid"
            onSubmit={(event) => {
              event.preventDefault();
              const parent = String(new FormData(event.currentTarget).get("parent") ?? "");
              void organize("organizeExploreTopic", {
                topicId: selected.id,
                layoutVersion: detail.topic.layoutVersion,
                parentId: parent || null,
                aliases: detail.topic.aliases ?? [],
              });
            }}
          >
            <label>
              Parent category
              <ChoiceSelect name="parent" defaultValue={selected.parentId ?? ""}>
                <option value="">Unfiled</option>
                {(topics?.items ?? [])
                  .filter(({ id }) => !topicPath(topics?.items ?? [], id).some((topic) => topic.id === selected.id))
                  .map(({ id, name }) => <option key={id} value={id}>{titleCase(name)}</option>)}
              </ChoiceSelect>
            </label>
            <button type="submit" className={styles.textAction} disabled={saving}>Save location</button>
            {mutationError && <p role="alert">{mutationError}</p>}
          </form>
        </details>
      )}
    />
  );
}
