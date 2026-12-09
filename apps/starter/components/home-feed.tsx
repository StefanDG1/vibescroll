"use client";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { Link2, Settings2 } from "lucide-react";
import { Button } from "@companynerve/ui";
import { ErrorState } from "./assistant-elements/error-state";
import {
  feedNeighbors,
  mergeFeedPage,
  sourceReadKey,
  type FeedDetail,
  type FeedEngagement,
  type FeedPage,
  type FeedPost,
} from "@/lib/home-feed";
import { feedDemoDetails, feedDemoPage } from "@/lib/home-feed-demo";
import { usePostsLive } from "@/lib/use-source-live";
import {
  feedBookmarkKey,
  readFeedBookmark,
  newReadyPosts,
  orderedReadyPosts,
  rememberSeenPost,
  seenPostIdentity,
  seenPostsOnDevice,
} from "@/lib/feed-continuity";
import { FeedPostCard } from "./home-feed-post";
import { HomePostAdvancedSettings } from "./home-post-advanced-settings";
import styles from "./home-feed.module.css";

type Props = {
  organizationId: string;
  viewerId?: string;
  initialPage?: FeedPage;
  demo?: boolean;
  visible?: boolean;
  readOnly: boolean;
  localPreview?: boolean;
  call: (operation: string, args: unknown) => Promise<any>;
  onSave: () => void;
  onPosts: () => void;
};

export function HomeFeed({
  organizationId,
  viewerId,
  initialPage,
  demo = false,
  visible = true,
  readOnly,
  localPreview,
  call,
  onSave,
  onPosts,
}: Props) {
  const page = demo ? feedDemoPage : initialPage;
  const [posts, setPosts] = useState<FeedPost[]>(page?.items ?? []);
  const [seenOnEntry, setSeenOnEntry] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [next, setNext] = useState(page?.next ?? null);
  const [loaded, setLoaded] = useState(!!page);
  const [loading, setLoading] = useState(!page);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [settingsPostId, setSettingsPostId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, FeedDetail>>(
    demo ? feedDemoDetails : {},
  );
  const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
  const [revision, setRevision] = useState(0);
  const [engagement, setEngagement] = useState<Record<string, FeedEngagement>>(
    {},
  );
  const [readerId, setReaderId] = useState<string | null>(null);
  const [recentReady, setRecentReady] = useState<
    { id: string; generation: number; createdAt: number }[]
  >([]);
  const [rememberReady, setRememberReady] = useState(false);
  const cursorByPost = useRef(
    new Map(
      (page?.items ?? []).map((post) => [
        String(post.id),
        null as string | null,
      ]),
    ),
  );
  const restoreScope = useRef<string | null>(null);
  const restoreTarget = useRef<string | null>(null);
  const bookmarkScope = useRef<string | null>(null);
  const wantedIds = useRef<string[]>([]);
  const staleDetails = useRef(new Set<string>());
  const requests = useRef(new Map<string, AbortController>());
  const pageFlight = useRef<AbortController | null>(null);
  const viewport = useRef<HTMLElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const gesture = useRef(0);
  const consumedGesture = useRef(-1);
  const liveKeys = useRef(new Map<string, string>());
  const readyPosts = orderedReadyPosts(posts, seenOnEntry);
  const currentPostId = readyPosts.some((post) => post.id === activeId)
    ? activeId
    : readyPosts[0]?.id;
  const neighborKey = JSON.stringify(
    feedNeighbors(readyPosts, currentPostId ?? null),
  );
  const neighbors: string[] = JSON.parse(neighborKey);
  const liveIds = [...neighbors].sort();
  const base = demo ? "/demo" : `/app/${organizationId}`;
  const clearAccess = useCallback(() => {
    try {
      if (bookmarkScope.current)
        sessionStorage.removeItem(bookmarkScope.current);
    } catch {
      /* Optional browser storage. */
    }
    pageFlight.current?.abort();
    for (const request of requests.current.values()) request.abort();
    requests.current.clear();
    staleDetails.current.clear();
    setDetails({});
    setEngagement({});
    setPosts([]);
    setNext(null);
    setDenied(true);
    setError("Posts are unavailable. Refresh to check your access.");
  }, []);

  usePostsLive(
    organizationId,
    liveIds,
    !demo && !denied,
    (snapshot) => {
      if (!snapshot) {
        clearAccess();
        return;
      }
      const metadata = Array.isArray(snapshot) ? snapshot : snapshot.sources;
      if (!Array.isArray(metadata)) return;
      if (!Array.isArray(snapshot)) {
        setReaderId(snapshot.readerId);
        setRecentReady(snapshot.recentReady);
      }
      setEngagement((current) => ({
        ...current,
        ...Object.fromEntries(
          metadata
            .filter((source: any) => source.engagement)
            .map((source: any) => {
              const incoming: FeedEngagement = source.engagement;
              const old = current[source._id];
              return [
                source._id,
                old?.scopeKey === incoming.scopeKey &&
                old.revision > incoming.revision
                  ? old
                  : incoming,
              ];
            }),
        ),
      }));
      const byId = new Map<string, any>(
        metadata.map((source: any) => [source._id, source]),
      );
      let changed = false;
      for (const id of liveIds) {
        const source = byId.get(id);
        const key = source ? sourceReadKey(source) : "unavailable";
        const previousKey = liveKeys.current.get(id);
        const retained = details[id];
        const replacedVersion =
          previousKey !== key &&
          !!retained &&
          !!source?.selectedAnalysisVersionId &&
          retained.analysisVersionId !== source.selectedAnalysisVersionId;
        if (
          !source ||
          source.state !== "ready" ||
          replacedVersion ||
          (!previousKey && !retained && requests.current.has(id)) ||
          (previousKey && previousKey !== key)
        ) {
          requests.current.get(id)?.abort();
          requests.current.delete(id);
          staleDetails.current.add(id);
          if (!source || source.state !== "ready" || replacedVersion) {
            setDetails((current) => {
              const copy = { ...current };
              delete copy[id];
              return copy;
            });
          }
          setDetailErrors((current) => {
            if (!current[id]) return current;
            const copy = { ...current };
            delete copy[id];
            return copy;
          });
          changed = true;
        }
        liveKeys.current.set(id, key);
      }
      if (changed) setRevision((value) => value + 1);
      for (const id of liveKeys.current.keys())
        if (!liveIds.includes(id)) liveKeys.current.delete(id);
      setPosts((current) =>
        current.flatMap((post) => {
          if (!liveIds.includes(post.id)) return [post];
          const source = byId.get(post.id);
          if (!source) return [];
          return [
            {
              ...post,
              title: source.title,
              state: source.state,
              generation: source.generation,
              authorName: source.linkPreview?.authorName ?? post.authorName,
              thumbnailAssetIds: [
                ...new Set([
                  ...(source.thumbnailAssetIds ?? []),
                  ...post.thumbnailAssetIds,
                ]),
              ].slice(0, 3),
            },
          ];
        }),
      );
    },
    true,
    true,
  );

  const loadPage = useCallback(
    async (cursor?: string, replace = false, restoring = false) => {
      if (pageFlight.current || demo || denied) return;
      const controller = new AbortController();
      pageFlight.current = controller;
      try {
        const response = await fetch(
          `/api/posts/${encodeURIComponent(organizationId)}?${new URLSearchParams(
            {
              ready: "1",
              ...(cursor ? { cursor } : {}),
            },
          )}`,
          {
            cache: "no-store",
            credentials: "same-origin",
            signal: controller.signal,
          },
        );
        // An old opaque cursor can expire. Keep the authenticated first page;
        // its live subscription still enforces current account/source access.
        if (restoring && response.status === 404) return;
        if ([401, 403, 404].includes(response.status)) {
          clearAccess();
          return;
        }
        if (!response.ok) throw Error("Read failed");
        const incoming: FeedPage = await response.json();
        if (controller.signal.aborted || (restoring && gesture.current > 0))
          return;
        if (replace) cursorByPost.current.clear();
        for (const post of incoming.items)
          if (!cursorByPost.current.has(post.id))
            cursorByPost.current.set(post.id, cursor ?? null);
        setPosts((current) =>
          cursor && !replace
            ? mergeFeedPage(current, incoming.items)
            : incoming.items,
        );
        setNext(incoming.next === cursor ? null : incoming.next);
        setLoaded(true);
        setError("");
        return incoming;
      } catch {
        if (!controller.signal.aborted)
          setError(
            "More posts could not be loaded. Your current post is still here.",
          );
      } finally {
        if (pageFlight.current === controller) {
          pageFlight.current = null;
          setLoading(false);
        }
      }
    },
    [organizationId, demo, denied, clearAccess],
  );

  const restoreReading = useEffectEvent(async () => {
    if (demo || !readerId || !loaded || denied) return;
    const key = feedBookmarkKey(readerId, organizationId);
    if (restoreScope.current === key) return;
    restoreScope.current = key;
    bookmarkScope.current = key;
    let saved = null;
    try {
      saved = readFeedBookmark(sessionStorage.getItem(key));
    } catch {
      /* Optional browser storage. */
    }
    const seen = viewerId
      ? seenPostsOnDevice(viewerId, organizationId)
      : new Set<string>();
    if (
      saved &&
      gesture.current === 0 &&
      !posts.some(
        (post) => post.state === "ready" && !seen.has(seenPostIdentity(post)),
      )
    ) {
      if (!cursorByPost.current.has(saved.sourceId) && saved.cursor)
        await loadPage(saved.cursor, true, true);
      if (cursorByPost.current.has(saved.sourceId) && gesture.current === 0) {
        restoreTarget.current = saved.sourceId;
        setActiveId(saved.sourceId);
      }
    }
    setRememberReady(true);
  });
  useEffect(() => {
    void restoreReading();
  }, [readerId, loaded, organizationId, demo, denied]);
  useEffect(() => {
    if (visible && viewerId && !demo && !denied) {
      // Take one snapshot per visit so reading a card does not move it under the user.
      // oxlint-disable-next-line react/set-state-in-effect
      setSeenOnEntry(seenPostsOnDevice(viewerId, organizationId));
    }
  }, [visible, viewerId, organizationId, demo, denied]);
  const visibleDetail = activeId ? details[activeId] : undefined;
  const hasActiveEngagement = !!currentPostId && !!(engagement[currentPostId] ?? details[currentPostId]?.engagement);
  const readActiveEngagement = useEffectEvent(async (sourceId: string) => {
    const items = await call("postEngagementRead", { organizationId, sourceIds: [sourceId] });
    const incoming = items?.find((item: FeedEngagement & { sourceId: string }) => item.sourceId === sourceId);
    if (incoming && !denied) setEngagement((current) =>
      current[sourceId] ? current : { ...current, [sourceId]: incoming });
  });
  useEffect(() => {
    if (!currentPostId || hasActiveEngagement || !visible || demo || denied || localPreview) return;
    const timer = setTimeout(() => { void readActiveEngagement(currentPostId).catch(() => {}); }, 1000);
    return () => clearTimeout(timer);
  }, [currentPostId, hasActiveEngagement, visible, demo, denied, localPreview]);
  useEffect(() => {
    if (
      visible &&
      viewerId &&
      visibleDetail &&
      !denied &&
      !demo &&
      !document.hidden
    )
      rememberSeenPost(viewerId, organizationId, visibleDetail);
  }, [visible, viewerId, organizationId, visibleDetail, denied, demo]);
  useEffect(() => {
    const target = restoreTarget.current;
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`feed-post-${target}`)
        ?.scrollIntoView({ block: "start", behavior: "instant" });
      restoreTarget.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [activeId, posts, rememberReady]);
  useEffect(() => {
    if (
      demo ||
      denied ||
      !rememberReady ||
      !readerId ||
      !activeId ||
      !cursorByPost.current.has(activeId)
    )
      return;
    try {
      sessionStorage.setItem(
        feedBookmarkKey(readerId, organizationId),
        JSON.stringify({
          version: 1,
          sourceId: activeId,
          cursor: cursorByPost.current.get(activeId),
          updatedAt: Date.now(),
        }),
      );
    } catch {
      /* Optional browser storage. */
    }
  }, [activeId, readerId, organizationId, rememberReady, demo, denied]);

  const initialRead = useEffectEvent(() => {
    if (!loaded && !denied) void loadPage();
  });
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Synchronize the initial authenticated request, including its access-denied response.
    initialRead();
  }, [loaded, denied, loadPage]);
  useEffect(
    () => () => {
      pageFlight.current?.abort();
      pageFlight.current = null;
      for (const request of requests.current.values()) request.abort();
      requests.current.clear();
    },
    [],
  );

  const fetchNeighborhood = useEffectEvent((wanted: string[]) => {
    if (demo || denied || !visible) return;
    for (const [id, request] of requests.current) {
      if (!wanted.includes(id)) {
        request.abort();
        requests.current.delete(id);
      }
    }
    wantedIds.current = wanted;
    for (const id of wanted) {
      if (
        (details[id] && !staleDetails.current.has(id)) ||
        requests.current.has(id) ||
        detailErrors[id]
      )
        continue;
      const controller = new AbortController();
      requests.current.set(id, controller);
      void fetch(
        `/api/feed/${encodeURIComponent(id)}?${new URLSearchParams({ organizationId })}`,
        {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        },
      )
        .then(async (response) => {
          if (controller.signal.aborted) return;
          if (response.redirected || response.status === 401) {
            clearAccess();
            return;
          }
          if ([403, 404].includes(response.status)) {
            setDetails((current) => {
              const copy = { ...current };
              delete copy[id];
              return copy;
            });
            throw Error(
              "This post is no longer available. Open Posts to check its status.",
            );
          }
          if (!response.ok) throw Error("The insights could not be loaded.");
          const detail: FeedDetail = await response.json();
          if (controller.signal.aborted) return;
          staleDetails.current.delete(id);
          if (detail.engagement) {
            const incoming = detail.engagement;
            setEngagement((current) => {
              const old = current[id];
              return old?.scopeKey === incoming.scopeKey &&
                old.revision > incoming.revision
                ? current
                : { ...current, [id]: incoming };
            });
          }
          setDetails((current) => {
            const retained = Object.entries(current).filter(
              ([key]) => key !== id,
            );
            retained.push([id, detail]);
            const recent = retained.filter(
              ([key]) => !wantedIds.current.includes(key),
            );
            return Object.fromEntries([
              ...recent.slice(-9),
              ...retained.filter(([key]) => wantedIds.current.includes(key)),
            ]);
          });
        })
        .catch((failure) => {
          if (!controller.signal.aborted)
            setDetailErrors((current) => ({
              ...current,
              [id]:
                failure instanceof TypeError
                  ? "Check your connection and try again."
                  : failure instanceof SyntaxError
                    ? "The insights could not be loaded. Try again."
                    : failure.message,
            }));
        })
        .finally(() => {
          if (requests.current.get(id) === controller)
            requests.current.delete(id);
        });
    }
    // Fetch once for the active neighborhood. Individual responses do not start another batch.
  });
  useEffect(() => {
    fetchNeighborhood(JSON.parse(neighborKey));
  }, [organizationId, demo, denied, visible, neighborKey, revision]);

  useEffect(() => {
    if (demo || !visible || denied) return;
    let lastCheck = 0;
    const revalidate = () => {
      if (document.hidden || Date.now() - lastCheck < 15_000) return;
      lastCheck = Date.now();
      for (const id of wantedIds.current) staleDetails.current.add(id);
      setDetailErrors({});
      setRevision((value) => value + 1);
    };
    window.addEventListener("focus", revalidate);
    window.addEventListener("online", revalidate);
    document.addEventListener("visibilitychange", revalidate);
    return () => {
      window.removeEventListener("focus", revalidate);
      window.removeEventListener("online", revalidate);
      document.removeEventListener("visibilitychange", revalidate);
    };
  }, [demo, visible, denied]);

  useEffect(() => {
    if (!visible) return;
    const browse = (event: Event) => {
      if (
        event instanceof KeyboardEvent &&
        !["PageDown", "ArrowDown", "End", " "].includes(event.key)
      )
        return;
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest(
          "input, textarea, select, [contenteditable=true], dialog[open]",
        )
      )
        return;
      gesture.current += 1;
    };
    window.addEventListener("wheel", browse, { passive: true });
    window.addEventListener("touchmove", browse, { passive: true });
    window.addEventListener("keydown", browse);
    return () => {
      window.removeEventListener("wheel", browse);
      window.removeEventListener("touchmove", browse);
      window.removeEventListener("keydown", browse);
    };
  }, [visible]);
  useEffect(() => {
    const feed = viewport.current;
    if (!visible || !feed || typeof feed.addEventListener !== "function") return;
    let distance = 0;
    let lastWheelEvent = 0;
    let movingUntil = 0;
    const advancePost = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        !(event.target instanceof Element) || event.target.closest("dialog[open]")) return;
      const direction = Math.sign(event.deltaY);
      for (let inner: Element | null = event.target; inner && inner !== feed; inner = inner.parentElement) {
        if (!(inner instanceof HTMLElement) || inner.scrollHeight <= inner.clientHeight + 1 ||
          !/^(auto|scroll|overlay)$/.test(getComputedStyle(inner).overflowY)) continue;
        if (direction < 0 ? inner.scrollTop > 1 : inner.scrollTop + inner.clientHeight < inner.scrollHeight - 1)
          return;
      }
      const active = feed.querySelector('[data-feed-current="true"]');
      const adjacent = direction > 0 ? active?.nextElementSibling : active?.previousElementSibling;
      if (!(adjacent instanceof HTMLElement) || !adjacent.hasAttribute("data-feed-post")) return;
      event.preventDefault();
      const now = performance.now();
      if (now < movingUntil) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? feed.clientHeight : 1);
      distance = now - lastWheelEvent > 160 || Math.sign(distance) !== direction ? delta : distance + delta;
      lastWheelEvent = now;
      if (Math.abs(distance) < 38) return;
      distance = 0;
      movingUntil = now + 380;
      const animate = document.documentElement.dataset.motion !== "off" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      adjacent.scrollIntoView({ block: "start", behavior: animate ? "smooth" : "instant" });
    };
    feed.addEventListener("wheel", advancePost, { passive: false });
    return () => feed.removeEventListener("wheel", advancePost);
  }, [visible]);
  useEffect(() => {
    if (
      !visible ||
      !next ||
      loading ||
      error ||
      denied ||
      !marker.current ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.isIntersecting &&
          document.visibilityState === "visible" &&
          consumedGesture.current !== gesture.current
        ) {
          consumedGesture.current = gesture.current;
          setLoading(true);
          setError("");
          void loadPage(next);
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [visible, next, loading, error, denied, loadPage]);

  return (
    <section
      ref={viewport}
      className={styles.feed}
      aria-label="Your analyzed posts"
      data-home-mode="browse"
      data-paused={!visible}
    >
      {!demo && loaded && newReadyPosts(posts, recentReady) > 0 && (
        <button
          type="button"
          className={styles.readyNotice}
          disabled={loading}
          onClick={() => {
            setLoading(true);
            void loadPage(undefined, true).then((incoming) => {
              const first = incoming?.items.find(
                (post) => post.state === "ready",
              );
              if (!first) return;
              restoreTarget.current = first.id;
              setActiveId(first.id);
            });
          }}
        >
          New posts ready
        </button>
      )}
      {!loaded && !error && (
        <output className={styles.feedPlaceholder} aria-label="Loading posts">
          <span className={styles.placeholderAuthor} aria-hidden="true" />
          <span className={styles.placeholderMedia} aria-hidden="true" />
          <span className={styles.placeholderActions} aria-hidden="true" />
          <span className={styles.placeholderCopy} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </output>
      )}
      {readyPosts.map((post) => (
        <FeedPostCard
          key={post.id}
          post={post}
          detail={details[post.id]}
          engagement={engagement[post.id] ?? details[post.id]?.engagement}
          onReaction={(ack) =>
            setEngagement((current) => {
              const previous = current[post.id] ?? details[post.id]?.engagement;
              if (
                !previous ||
                previous.scopeKey !== ack.scopeKey ||
                previous.revision > ack.revision
              )
                return current;
              return {
                ...current,
                [post.id]: {
                  ...previous,
                  likes:
                    ack.likes ??
                    Math.max(
                      0,
                      previous.likes +
                        Number(ack.liked) -
                        Number(previous.liked),
                    ),
                  shares: ack.shares ?? previous.shares,
                  liked: ack.liked,
                  revision: ack.revision,
                },
              };
            })
          }
          active={visible && neighbors.includes(post.id)}
          mode="browse"
          current={post.id === currentPostId}
          demo={demo}
          error={detailErrors[post.id]}
          organizationId={organizationId}
          readOnly={readOnly}
          localPreview={localPreview}
          call={call}
          base={base}
          onVisible={() => {
            if (!restoreTarget.current || restoreTarget.current === post.id)
              setActiveId(post.id);
          }}
          onRetry={() => {
            requests.current.get(post.id)?.abort();
            requests.current.delete(post.id);
            staleDetails.current.add(post.id);
            setDetailErrors((current) => {
              const copy = { ...current };
              delete copy[post.id];
              return copy;
            });
            setRevision((value) => value + 1);
          }}
          settingsAction={
            <button
              className="post-advanced-trigger"
              type="button"
              aria-haspopup="dialog"
              aria-controls="post-settings"
              aria-expanded={settingsPostId === post.id}
              title="Advanced settings"
              onClick={() => setSettingsPostId(post.id)}
            >
              <Settings2 size={17} aria-hidden="true" />
              <span>Advanced settings</span>
            </button>
          }
        />
      ))}
      {settingsPostId && (
        <HomePostAdvancedSettings
          key={settingsPostId}
          sourceId={settingsPostId}
          organizationId={organizationId}
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setSettingsPostId(null);
          }}
          demo={demo}
          readOnly={readOnly}
          call={call}
          demoDetail={demo ? details[settingsPostId] : undefined}
          onRefresh={() => {
            requests.current.get(settingsPostId)?.abort();
            requests.current.delete(settingsPostId);
            staleDetails.current.add(settingsPostId);
            setDetailErrors((current) => {
              const copy = { ...current };
              delete copy[settingsPostId];
              return copy;
            });
            setRevision((value) => value + 1);
          }}
        />
      )}
      {loaded && !error && readyPosts.length === 0 && (
        <div className={styles.empty}>
          <Link2 size={28} aria-hidden="true" />
          <h2>Your insights start here</h2>
          <p>
            {posts.length || next
              ? "There are no analyzed posts on this page. Open Posts for saved and processing links, or browse the next page."
              : "Save a post to turn its ideas into your next project."}
          </p>
          <div className={styles.emptyActions}>
            <Button disabled={readOnly && !demo} onClick={onSave}>
              Save a link
            </Button>
            <Button variant="ghost" onClick={() => onPosts()}>
              View saved posts
            </Button>
          </div>
        </div>
      )}
      <div ref={marker} className={styles.end} aria-busy={loading}>
        {error && (
          <ErrorState
            title="Posts unavailable"
            detail={error}
            onRetry={
              denied
                ? undefined
                : () => {
                    setLoading(true);
                    setError("");
                    void loadPage(next ?? undefined);
                  }
            }
            action={denied ? <a href={base}>Refresh access</a> : undefined}
          />
        )}
        {loading && loaded && <output>Loading more posts…</output>}
        {!loading && next && !denied && (
          <Button
            variant="outline"
            onClick={() => {
              consumedGesture.current = gesture.current;
              setLoading(true);
              setError("");
              void loadPage(next);
            }}
          >
            Load more posts
          </Button>
        )}
        {loaded && !next && readyPosts.length > 0 && (
          <span>
            You’re up to date.{" "}
            <a href={`#feed-post-${readyPosts[0].id}`}>Back to first post</a>
          </span>
        )}
      </div>
    </section>
  );
}
