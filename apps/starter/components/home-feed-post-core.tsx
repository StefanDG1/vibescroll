"use client";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
  type PointerEvent,
} from "react";
import {
  ArrowDown,
  BookmarkPlus,
  MessageSquareText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderGit2,
  Globe,
  MoreHorizontal,
  MoreVertical,
  Play,
  Settings2,
  ArrowUpRight,
  FileText,
  Video,
  Heart,
  Image as ImageIcon,
  X,
} from "lucide-react";
import {
  PostMediaCarousel,
  PostOriginals,
} from "./post-source-media";
import { useInterfaceMotion } from "./motion-preference";
import { InsightCardControl } from "./insight-card-control";
import { PostInsightStrip } from "./post-insight-strip";
import { HomePostSlides, type PostSlidesControl } from "./home-post-slides";
import { PostLinkText, PostTextCard } from "./post-text-card";
import { PostInsightResources, PostResourceCard } from "./post-resource-card";
import { PostEngagement } from "./post-engagement";
import { ProjectProposalComposer, type ApplyToPost } from "./project-proposal-composer";
import type { ProjectMark } from "./project-mark";
import { usePostReaction } from "./use-post-reaction";
import { FeedTour } from "./feed-tour";
import { SettingsPanel } from "./settings-panel";
import { ErrorState } from "./assistant-elements/error-state";
import { ProposalArtifactCore } from "./assistant-elements/proposal-artifact-core";
import { insightPresentation } from "../../../packages/insights/presentation";
import {
  postTopicName,
  projectLabel,
  type FeedDetail,
  type FeedInsight,
  type FeedPost,
  type FeedEngagement,
  type HomeMode,
} from "../lib/home-feed";
import styles from "./home-feed.module.css";
export type FeedCardPost = Pick<
  FeedPost,
  "title" | "authorName" | "kind" | "thumbnailAssetIds"
> & { id: string };

export function FeedPostCardCore({
  post,
  detail,
  engagement: observedEngagement,
  onReaction,
  active,
  demo,
  error,
  organizationId,
  readOnly,
  localPreview,
  call,
  base,
  onVisible,
  onRetry,
  nextPost,
  preview,
  renderThumbnail,
  renderImage,
  renderProposal,
  renderProjectMark,
  onNavigate,
  projectPanel,
  evidence,
  showTour = true,
  endLabel = "You’re up to date",
  observedState,
  showPlayControl = true,
  mode,
  current = false,
  onAdvance,
  onViewFrame,
  skipped = false,
  fullReader = false,
  settingsAction,
  canApply = true,
  requestedInsightId,
}: {
  post: FeedCardPost;
  detail?: FeedDetail;
  engagement?: FeedEngagement;
  onReaction: (
    value: Pick<FeedEngagement, "scopeKey" | "liked" | "revision"> &
      Partial<Pick<FeedEngagement, "likes" | "shares">>,
  ) => void;
  active: boolean;
  demo: boolean;
  error?: string;
  organizationId: string;
  readOnly: boolean;
  localPreview?: boolean;
  call: (operation: string, args: unknown) => Promise<any>;
  base: string;
  onVisible: () => void;
  onRetry: () => void;
  nextPost?: FeedCardPost;
  renderThumbnail?: (props: {
    candidates: string[];
    kind: string;
    demo?: boolean;
    priority?: boolean;
    ambient?: boolean;
    resolve?: (id: string) => string;
    fallback?: ReactNode;
  }) => ReactNode;
  renderImage?: (props: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    fill?: boolean;
    sizes?: string;
    className?: string;
  }) => ReactNode;
  renderProposal?: (
    props: ComponentProps<typeof ProposalArtifactCore>,
  ) => ReactNode;
  renderProjectMark?: (props: ComponentProps<typeof ProjectMark>) => ReactNode;
  onNavigate?: (url: string) => void;
  projectPanel?: ReactNode;
  evidence?: ReactNode;
  showTour?: boolean;
  endLabel?: string;
  observedState?: ReactNode;
  showPlayControl?: boolean;
  mode?: HomeMode;
  current?: boolean;
  onAdvance?: (restore?: () => Promise<boolean>) => void;
  onViewFrame?: (frame: NonNullable<FeedInsight["frame"]>) => void;
  skipped?: boolean;
  fullReader?: boolean;
  settingsAction?: ReactNode;
  canApply?: boolean;
  requestedInsightId?: string;
  preview?: {
    resolveThumbnail: (id: string, ownerId?: string) => string;
    resolveEvidenceFrame?: (id: string) => string;
    onContinue: () => void;
    onProof?: (kind: "insight" | "frame") => void;
    evidence?: ReactNode;
  };
}) {
  const article = useRef<HTMLElement>(null);
  const snapDetails = useRef<HTMLDialogElement>(null);
  const sheetGesture = useRef<number | null>(null);
  const reportVisible = useEffectEvent(onVisible);
  const [selected, setSelected] = useState<string | null>(null);
  const [expandedPlan, setExpandedPlan] = useState<string | null>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [demoLiked, setDemoLiked] = useState(true);
  const [demoLikeAnimation, setDemoLikeAnimation] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const [projectsExpanded, setProjectsExpanded] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const applyRef = useRef<ApplyToPost>(null);
  const sourceRef = useRef<HTMLElement>(null);
  const sourceCopyRef = useRef<HTMLDivElement>(null);
  const slideControlRef = useRef<PostSlidesControl>(null);
  const collapseProgressRef = useRef(0);
  const morphRafRef = useRef<number | null>(null);
  const wheelSettleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchGesture = useRef<{
    startY: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    startProgress: number;
    startScrollTop: number;
    mode: "idle" | "scrub" | "scroll";
  } | null>(null);
  const stripGestureStart = useRef<number | null>(null);
  const expandGuarded = useRef(false);
  const expandGuardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [quickApplyHost, setQuickApplyHost] = useState<HTMLSpanElement | null>(null);
  const interfaceMotion = useInterfaceMotion();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  const uid = useId();
  const sourceHref = preview
    ? "/onboarding"
    : demo
      ? `/demo?source=demo-${post.id.endsWith("-1") ? "1" : "0"}`
      : `${base}/posts/${post.id}${fullReader ? "" : "?from=home"}`;
  const title = detail?.title ?? post.title;
  const author = detail?.authorName ?? post.authorName ?? "Saved post";
  const slides = detail?.slides ?? [];
  const showCarousel =
    slides.some((slide) => slide.kind === "image") || slides.length > 1;
  const creatorHref = detail?.creatorKey
    ? `${base}/creators/${encodeURIComponent(detail.creatorKey)}`
    : null;
  const isVideo =
    !showCarousel &&
    (demo ||
      post.kind === "upload" ||
      (detail?.durationMs ?? 0) > 0 ||
      /\/(reel|shorts|video)\/|youtu\.be\//.test(detail?.url ?? ""));
  const candidates = detail?.thumbnailAssetIds.length
    ? detail.thumbnailAssetIds
    : post.thumbnailAssetIds;
  const topics = detail?.categoryKeys ?? [];
  const insights = detail?.insights ?? [];
  const expandedInsight =
    selected === null
      ? insights[0]
      : insights.find((item) => item.id === selected);
  const insight = insights[0];
  const analysisVersionId = detail?.analysisVersionId;
  const allProjects = detail?.allProjects ?? detail?.projects ?? [];
  const proposals = detail?.proposals ?? [];
  const openPlan =
    expandedPlan === undefined && !mode ? proposals[0]?.id : expandedPlan;
  const recommendations =
    detail?.suggestions.items
      .filter(
        (project) =>
          project.fit.matched > 0 &&
          !proposals.some((plan) => plan.projectId === project.id),
      )
      .slice(0, Math.max(0, 3 - proposals.length)) ?? [];
  const engagement = demo ? detail?.engagement : observedEngagement;
  const { displayedLiked, displayedLikes, like, likeError, likeAnimation } = usePostReaction({
    organizationId,
    sourceId: post.id,
    engagement,
    readOnly,
    call,
    onReaction,
    onLikeStarted: mode === "browse" ? () => applyRef.current?.open() : undefined,
  });
  async function reviewLike() {
    if (demo) {
      const prior = demoLiked;
      setDemoLiked(true);
      onAdvance?.(async () => {
        setDemoLiked(prior);
        return true;
      });
    } else if (engagement?.liked) {
      onAdvance?.(async () => true);
    } else {
      const result = await like(true);
      if (result && engagement) {
        const prior = engagement;
        onAdvance?.(
          async () => !!(await like(prior.liked, { ...prior, ...result })),
        );
      }
    }
  }
  function likeFromMedia() {
    if (demo && !demoLiked) {
      setDemoLiked(true);
      setDemoLikeAnimation((value) => value + 1);
    }
    else if (engagement && !displayedLiked) void like(true);
  }
  function pointerDown(event: PointerEvent<HTMLElement>) {
    if (
      !mode ||
      !event.isPrimary ||
      event.pointerType !== "touch" ||
      (event.target as Element).closest(
        "button, a, input, textarea, select, video, [data-post-carousel]",
      )
    )
      return;
    touchStart.current = { x: event.clientX, y: event.clientY };
  }
  function pointerUp(event: PointerEvent<HTMLElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !mode) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.5) {
      lastTap.current = 0;
      if (mode === "review") {
        if (x < 0) onAdvance?.();
        else void reviewLike();
      }
      return;
    }
    if (
      mode === "review" ||
      Math.abs(x) > 12 ||
      Math.abs(y) > 12 ||
      !(event.target as Element).closest("[data-post-media]")
    )
      return;
    if (event.timeStamp - lastTap.current < 280 && lastTap.current > 0) {
      likeFromMedia();
      lastTap.current = 0;
    } else lastTap.current = event.timeStamp;
  }
  useEffect(() => {
    if (!article.current || typeof IntersectionObserver === "undefined") return;
    if (mode === "snap") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && (mode !== "browse" || entry.intersectionRatio >= 0.6))
          reportVisible();
      },
      mode === "browse" ? { threshold: 0.6 } : { rootMargin: "-10% 0px -55% 0px" },
    );
    observer.observe(article.current);
    return () => observer.disconnect();
  }, [mode]);
  function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({
      block: "start",
      behavior: interfaceMotion ? "smooth" : "instant",
    });
  }
  function openSnapDetails() {
    const panel = snapDetails.current;
    if (!panel || panel.open) return;
    article.current
      ?.querySelector('[data-feed-column="source"]')
      ?.scrollIntoView({ block: "start", behavior: "instant" });
    panel.showModal();
  }
  function skip() {
    if (!nextPost) return;
    scrollTo(`feed-post-${nextPost.id}`);
    if (mode === "snap") return;
    document
      .getElementById(`feed-title-${nextPost.id}`)
      ?.focus({ preventScroll: true });
  }
  const thumbnailResolver = preview
    ? (id: string) => preview.resolveThumbnail(id, post.id)
    : undefined;
  const quickApply =
    mode === "browse" && !demo && !preview && !readOnly && canApply &&
    projectPanel === undefined && Boolean(detail?.projects.length && insight && analysisVersionId);
  const reactions = preview ? (
    <button
      type="button"
      className="button primary"
      onClick={preview.onContinue}
    >
      <BookmarkPlus size={16} aria-hidden="true" /> Keep this post
    </button>
  ) : (
    <PostEngagement
      likes={
        demo && engagement
          ? engagement.likes + (demoLiked ? 0 : -1)
          : displayedLikes
      }
      requests={engagement?.shares}
      liked={demo ? demoLiked : displayedLiked}
      animation={mode === "browse" ? (demo ? demoLikeAnimation : likeAnimation) : 0}
      hideUnavailable={mode === "browse"}
      onLike={
        demo
          ? () => {
              if (!demoLiked) setDemoLikeAnimation((value) => value + 1);
              setDemoLiked(!demoLiked);
            }
          : engagement && !readOnly
            ? () => void like()
            : undefined
      }
      notice={likeError}
      onSettings={mode ? undefined : () => setSettingsOpen(true)}
      action={quickApply && (
        <span className={styles.applyHost} ref={setQuickApplyHost} />
      )}
    />
  );
  const next = nextPost ? (
    <button type="button" className={styles.next} onClick={skip}>
      <Thumbnail
        render={renderThumbnail}
        candidates={nextPost.thumbnailAssetIds}
        kind={nextPost.kind}
        demo={demo}
        resolve={
          preview
            ? (id: string) => preview.resolveThumbnail(id, nextPost.id)
            : undefined
        }
      />
      <span>
        <small>Next post</small>
        <strong>{nextPost.title}</strong>
      </span>
      <ChevronRight size={19} aria-hidden="true" />
    </button>
  ) : (
    <div className={styles.nextEnd}>{endLabel}</div>
  );
  useEffect(() => {
    return () => {
      if (expandGuardTimer.current) clearTimeout(expandGuardTimer.current);
      if (wheelSettleTimer.current) clearTimeout(wheelSettleTimer.current);
      if (morphRafRef.current !== null) cancelAnimationFrame(morphRafRef.current);
    };
  }, []);

  const applyMorphVar = useEffectEvent((progress: number, scrubbing: boolean) => {
    const clamped = Math.min(1, Math.max(0, progress));
    collapseProgressRef.current = clamped;
    const el = sourceRef.current;
    if (!el) return;
    if (scrubbing) el.setAttribute("data-morph-scrubbing", "true");
    else el.removeAttribute("data-morph-scrubbing");
    if (morphRafRef.current !== null) cancelAnimationFrame(morphRafRef.current);
    morphRafRef.current = requestAnimationFrame(() => {
      morphRafRef.current = null;
      sourceRef.current?.style.setProperty("--collapse", clamped.toFixed(4));
    });
  });

  const settleMorph = useEffectEvent((expanded: boolean) => {
    if (wheelSettleTimer.current) {
      clearTimeout(wheelSettleTimer.current);
      wheelSettleTimer.current = null;
    }
    const target = expanded ? 1 : 0;
    collapseProgressRef.current = target;
    const el = sourceRef.current;
    if (el) {
      el.removeAttribute("data-morph-scrubbing");
      el.style.setProperty("--collapse", String(target));
    }
    setProjectsExpanded(expanded);
  });

  function expandProjectsSmooth() {
    settleMorph(true);
  }

  function restorePostMedia() {
    expandGuarded.current = true;
    if (expandGuardTimer.current) clearTimeout(expandGuardTimer.current);
    expandGuardTimer.current = setTimeout(() => {
      expandGuarded.current = false;
    }, 360);
    settleMorph(false);
    if (workspaceOpen) {
      applyRef.current?.closeWorkspace?.();
    }
    sourceCopyRef.current?.scrollTo({
      top: 0,
      behavior: interfaceMotion ? "smooth" : "instant",
    });
  }

  const isWorkspaceOpen = useEffectEvent(() => workspaceOpen);

  useEffect(() => {
    if (mode !== "browse") return;
    const copyEl = sourceCopyRef.current;
    if (!copyEl) return;
    const SCRUB_TRAVEL = 156;

    const onWheel = (event: WheelEvent) => {
      if (typeof window === "undefined" || window.innerWidth > 720) return;
      if (Math.abs(event.deltaY) < 1) return;
      const p = collapseProgressRef.current;
      const dy = event.deltaY;

      // Scrubbing downward 0 -> 1 collapses the insight card smoothly into the docked pill.
      if (dy > 0 && p < 1 && !expandGuarded.current) {
        event.preventDefault();
        event.stopPropagation();
        const next = Math.min(1, p + dy / SCRUB_TRAVEL);
        applyMorphVar(next, true);
        if (next >= 0.995) {
          settleMorph(true);
        } else {
          if (wheelSettleTimer.current) clearTimeout(wheelSettleTimer.current);
          wheelSettleTimer.current = setTimeout(() => {
            settleMorph(collapseProgressRef.current >= 0.32);
          }, 180);
        }
        return;
      }

      // While minimized in Proposals/Workspace, keep extra downward wheel from chaining into the outer feed snap.
      if (
        dy > 0 &&
        p >= 0.99 &&
        copyEl.scrollTop + copyEl.clientHeight >= copyEl.scrollHeight - 2
      ) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      // Scrubbing upward 1 -> 0 when scrolled to top of Proposals smoothly unfolds the carousel.
      if (dy < 0 && p > 0 && !isWorkspaceOpen() && copyEl.scrollTop <= 0) {
        event.preventDefault();
        event.stopPropagation();
        const next = Math.max(0, p + dy / SCRUB_TRAVEL);
        applyMorphVar(next, true);
        if (next <= 0.005) {
          settleMorph(false);
        } else {
          if (wheelSettleTimer.current) clearTimeout(wheelSettleTimer.current);
          wheelSettleTimer.current = setTimeout(() => {
            settleMorph(collapseProgressRef.current >= 0.65);
          }, 180);
        }
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      if (typeof window === "undefined" || window.innerWidth > 720) return;
      const y = event.touches[0]?.clientY;
      if (y === undefined) return;
      touchGesture.current = {
        startY: y,
        lastY: y,
        lastTime: performance.now(),
        velocity: 0,
        startProgress: collapseProgressRef.current,
        startScrollTop: copyEl.scrollTop,
        mode: "idle",
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      const g = touchGesture.current;
      const y = event.touches[0]?.clientY;
      if (!g || y === undefined) return;
      const now = performance.now();
      const dt = Math.max(1, now - g.lastTime);
      g.velocity = (g.lastY - y) / dt; // positive = finger moving up (collapsing)
      g.lastY = y;
      g.lastTime = now;
      const deltaUp = g.startY - y;

      if (g.mode === "idle") {
        if (Math.abs(deltaUp) < 6) return;
        const canCollapse = deltaUp > 0 && g.startProgress < 1 && !expandGuarded.current;
        const canExpand =
          deltaUp < 0 &&
          g.startProgress > 0 &&
          !isWorkspaceOpen() &&
          g.startScrollTop <= 2 &&
          copyEl.scrollTop <= 2;
        if (canCollapse || canExpand) {
          g.mode = "scrub";
        } else {
          g.mode = "scroll";
          return;
        }
      }

      if (g.mode === "scrub") {
        event.preventDefault();
        const next = Math.min(1, Math.max(0, g.startProgress + deltaUp / SCRUB_TRAVEL));
        applyMorphVar(next, true);
      }
    };

    const onTouchEnd = () => {
      const g = touchGesture.current;
      touchGesture.current = null;
      if (!g || g.mode !== "scrub") return;
      const p = collapseProgressRef.current;
      const projected = p + g.velocity * 140;
      const threshold = g.startProgress < 0.5 ? 0.32 : 0.68;
      settleMorph(projected >= threshold);
    };

    copyEl.addEventListener("wheel", onWheel, { passive: false });
    copyEl.addEventListener("touchstart", onTouchStart, { passive: true });
    copyEl.addEventListener("touchmove", onTouchMove, { passive: false });
    copyEl.addEventListener("touchend", onTouchEnd, { passive: true });
    copyEl.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      copyEl.removeEventListener("wheel", onWheel);
      copyEl.removeEventListener("touchstart", onTouchStart);
      copyEl.removeEventListener("touchmove", onTouchMove);
      copyEl.removeEventListener("touchend", onTouchEnd);
      copyEl.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [mode]);

  const projectComposer =
    mode && detail?.projects.length && insight && analysisVersionId ? (
      <ProjectProposalComposer
        key={`${post.id}:${analysisVersionId}`}
        organizationId={organizationId}
        sourceId={post.id}
        analysisVersionId={analysisVersionId}
        insight={{ ...insight, title: insight.title ?? insight.claim }}
        insights={insights}
        sourceTitle={title}
        projects={detail.projects}
        compactProjects={allProjects}
        existingProposals={proposals}
        aiFirst={mode === "browse" && !demo}
        localPreview={localPreview}
        showRepositoryIcons={!!renderProjectMark && !demo && !localPreview}
        quickActionHost={quickApplyHost}
        hideQuickApply={mode === "browse"}
        inlineWorkspace={mode === "browse"}
        onFocusProjects={mode === "browse" ? expandProjectsSmooth : undefined}
        onExpandOtherProjects={mode === "browse" ? expandProjectsSmooth : undefined}
        onWorkspaceOpenChange={
          mode === "browse"
            ? (nextOpen) => {
                setWorkspaceOpen(nextOpen);
                if (nextOpen) expandProjectsSmooth();
              }
            : undefined
        }
        applyRef={mode === "browse" ? applyRef : undefined}
        suggestions={detail.suggestions.items}
        disabled={readOnly || demo || !canApply}
        call={call}
        onSaved={onRetry}
        onPreferencesChange={onRetry}
      />
    ) : null;
  const displayPoster = mode === "browse" && candidates.length === 0 && slides.length > 0
    ? [slides[0].id]
    : candidates;
  const activeSlideHasMedia =
    activeSlide === 0
      ? demo || displayPoster.length > 0
      : activeSlide <= insights.length
        ? Boolean(insights[activeSlide - 1]?.frame)
        : false;
  const caption = detail?.caption?.trim();
  const summary = detail?.summary?.trim();
  const hasPoster = demo || displayPoster.length > 0;
  const firstSlideSummary = mode === "browse" && hasPoster
    ? summary
    : undefined;
  const fallbackText = (
    <PostTextCard text={caption || (firstSlideSummary ? undefined : summary) || title} embedded />
  );
  const postHeading = fullReader ? (
    <h1 id={`feed-title-${post.id}`} tabIndex={-1}>{title}</h1>
  ) : (
    <h2 id={`feed-title-${post.id}`} tabIndex={-1}>{title}</h2>
  );
  const postTopicsBlock = topics.length ? (
    <ul className={styles.tags} aria-label="Categories">
      {topics.slice(0, fullReader ? 6 : 4).map((topic) => (
        <li key={topic}>
          {mode === "browse" ? (
            <a href={`${demo ? "/demo?view=posts&" : `${base}/posts?`}category=${encodeURIComponent(topic)}`}>
              {postTopicName(topic)}
            </a>
          ) : postTopicName(topic)}
        </li>
      ))}
    </ul>
  ) : null;
  const poster = (
    <div
      className={mode === "browse" && hasPoster ? `${styles.poster} ${styles.posterWithSummary}` : styles.poster}
      data-post-media
      data-has-poster={hasPoster}
      data-media-kind={post.kind}
    >
      {demo ? (
        <ImageView
          render={renderImage}
          src={post.id.endsWith("-1") ? "/product/setup-poster.png" : "/product/overview-poster.png"}
          alt="VibeScroll walkthrough"
          fill
          sizes="(max-width:720px) 100vw, 680px"
          className={styles.demoPoster}
        />
      ) : showCarousel && mode !== "browse" ? (
        <PostMediaCarousel key={post.id} slides={slides} original={detail?.url} />
      ) : mode === "browse" && !displayPoster.length ? (
        fallbackText
      ) : (
        <Thumbnail
          render={renderThumbnail}
          candidates={displayPoster}
          kind={post.kind}
          priority={Boolean(preview || (mode && current))}
          ambient={mode === "browse"}
          resolve={thumbnailResolver}
          fallback={mode === "browse" ? fallbackText : undefined}
        />
      )}
      {showPlayControl && isVideo && (detail?.url || displayPoster.length > 0 || demo) &&
        (detail?.url ? (
          <a className={styles.play} href={detail.url} target="_blank" rel="noopener noreferrer"
            aria-label="Watch original post">
            <Play size={28} fill="currentColor" aria-hidden="true" />
          </a>
        ) : (
          <span className={styles.play} aria-hidden="true">
            <Play size={28} fill="currentColor" />
          </span>
        ))}
      {detail?.durationMs != null && detail.durationMs > 0 && !showCarousel && (
        <span className={styles.duration}>
          {Math.floor(detail.durationMs / 60000)}:
          {String(Math.floor(detail.durationMs / 1000) % 60).padStart(2, "0")}
        </span>
      )}
    </div>
  );
  const totalSlides = 1 + insights.length + (detail?.resources?.length ?? 0);
  const activeInsight =
    activeSlide >= 1 && activeSlide <= insights.length
      ? insights[activeSlide - 1]
      : undefined;
  const activeResource =
    activeSlide > insights.length
      ? detail?.resources?.[activeSlide - 1 - insights.length]
      : undefined;
  const miniStripTitle = activeInsight
    ? (activeInsight.title ?? activeInsight.claim)
    : activeResource
      ? activeResource.name
      : title;
  const miniStripSubtitle = activeInsight
    ? `Insight ${activeSlide} of ${insights.length}`
    : activeResource
      ? `Resource · ${activeSlide + 1} / ${totalSlides}`
      : totalSlides > 1
        ? `Slide 1 of ${totalSlides}`
        : "Original post";
  const miniStripThumbIds = activeInsight?.frame
    ? [activeInsight.frame.id]
    : activeResource
      ? []
      : displayPoster;
  const miniStripHasThumb = Boolean(
    activeInsight?.frame || (!activeResource && hasPoster),
  );
  const sourceSection = () => (
    <section
      ref={sourceRef}
      className={styles.source}
      data-feed-column="source"
      data-active-slide-media={mode === "browse" ? activeSlideHasMedia : undefined}
      data-projects-expanded={mode === "browse" && projectsExpanded ? "true" : undefined}
      data-workspace-open={mode === "browse" && workspaceOpen ? "true" : undefined}
      aria-labelledby={`feed-title-${post.id}`}
      onPointerDown={pointerDown}
      onPointerUp={pointerUp}
      onPointerCancel={() => {
        touchStart.current = null;
      }}
    >
      <div className={styles.creator}>
        {creatorHref ? (
          <a href={creatorHref} className={styles.creatorLink}>
            <span className={styles.avatar} aria-hidden="true">
              {author.slice(0, 1).toUpperCase()}
            </span>
            <strong>{author}</strong>
          </a>
        ) : (
          <>
            <span className={styles.avatar} aria-hidden="true">
              {author.slice(0, 1).toUpperCase()}
            </span>
            <strong>{author}</strong>
          </>
        )}
        {detail?.url ? (
          <PostOriginals urls={detail.originalLinks ?? [detail.url]} />
        ) : null}
        {settingsAction}
        {!mode && !demo && !preview && showTour && <FeedTour />}
        {!mode && (
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={`Post settings for ${title}`}
          >
            <MoreVertical size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      {mode === "browse" && (
        <div
          className={styles.miniPostStripWrap}
          data-mini-post-strip
          data-visible={projectsExpanded || undefined}
          inert={!projectsExpanded}
        >
          <div
            className={styles.miniPostStrip}
            onTouchStart={(event) => {
              stripGestureStart.current = event.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(event) => {
              const startY = stripGestureStart.current;
              stripGestureStart.current = null;
              const endY = event.changedTouches[0]?.clientY;
              if (startY !== null && endY !== undefined && endY - startY > 22) {
                restorePostMedia();
              }
            }}
          >
            <button
              type="button"
              className={styles.miniExpandTrigger}
              aria-label={`Show full post: ${miniStripTitle}`}
              onClick={restorePostMedia}
            >
              <span className={styles.miniThumb} aria-hidden="true">
                {miniStripHasThumb ? (
                  <Thumbnail
                    render={renderThumbnail}
                    candidates={miniStripThumbIds}
                    kind={activeInsight?.frame ? "upload" : post.kind}
                    demo={demo}
                    resolve={
                      activeInsight?.frame
                        ? preview?.resolveEvidenceFrame
                        : thumbnailResolver
                    }
                  />
                ) : activeResource ? (
                  <Globe size={16} />
                ) : (
                  <FileText size={16} />
                )}
              </span>
              <span className={styles.miniCopy}>
                <strong>{miniStripTitle}</strong>
                <small>{miniStripSubtitle}</small>
              </span>
              <ChevronDown size={16} className={styles.miniChevron} aria-hidden="true" />
            </button>
            {totalSlides > 1 && (
              <div className={styles.miniSteppers} aria-label="Change active slide">
                <button
                  type="button"
                  aria-label="Previous slide"
                  disabled={activeSlide === 0}
                  onClick={() => slideControlRef.current?.show(activeSlide - 1)}
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  disabled={activeSlide >= totalSlides - 1}
                  onClick={() => slideControlRef.current?.show(activeSlide + 1)}
                >
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {mode === "browse" ? (
        <HomePostSlides
          controlRef={slideControlRef}
          requestedInsightId={requestedInsightId}
          onSlideChange={(index) => setActiveSlide(index)}
          resources={detail?.resources?.map((resource) => {
            const related = insights.find((insight) => insight.id === resource.insights[0]?.insightId);
            const note = resource.insights.find((association) => association.note)?.note ?? related?.title;
            return {
              id: `resource:${resource.id}`,
              label: resource.name,
              card: <PostResourceCard resource={resource} note={note} slide />,
            };
          })}
          insights={insights.map((item, insightIndex) => ({
            id: item.id,
            card: (
              <div
                className={styles.insightSlide}
                data-insight-id={item.id}
                data-has-frame={Boolean(item.frame) || undefined}
                data-scroll-within-post
              >
                {item.frame && (
                  <button
                    className={styles.slideFrame}
                    type="button"
                    aria-label="View source frame"
                    onClick={() => item.frame && onViewFrame?.(item.frame)}
                  >
                    {demo ? (
                      <ImageView
                        render={renderImage}
                        src={`/product/${item.frame.id}.webp`}
                        alt=""
                        fill
                        sizes="(max-width:720px) 100vw, 620px"
                        className={styles.demoInsightFrame}
                      />
                    ) : (
                      <Thumbnail
                        render={renderThumbnail}
                        candidates={[item.frame.id]}
                        kind="upload"
                        ambient
                        resolve={preview?.resolveEvidenceFrame}
                      />
                    )}
                    <span><ImageIcon size={15} aria-hidden="true" /> Source frame</span>
                  </button>
                )}
                <div className={`${styles.slideCopy}${item.frame ? "" : ` ${styles.textOnlySlideCopy}`}`}>
                  {!item.frame && (
                    <span className={styles.slideEyebrow}>
                      Insight {insightIndex + 1} of {insights.length}
                    </span>
                  )}
                  <h3><PostLinkText text={item.title ?? item.claim} /></h3>
                  {item.title && item.title !== item.claim && <p><PostLinkText text={item.claim} /></p>}
                  {!item.frame && item.hasTranscript && (
                    <a href={`${sourceHref}#source-transcript`}>View transcript</a>
                  )}
                  <PostInsightResources resources={detail?.resources} insightId={item.id} />
                </div>
              </div>
            ),
          }))}
        >
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Let keyboard readers scroll the complete post summary. */}
          <section className={styles.insightSlide} data-scroll-within-post aria-label="Post preview and summary" tabIndex={0}>
            {hasPoster ? poster : null}
            <div className={`${styles.slideCopy} ${styles.postSlideCopy}`} data-post-slide-copy>
              <div className={styles.postSlideHeader}>
                {postHeading}
                {postTopicsBlock}
              </div>
              {firstSlideSummary ? (
                <p data-post-summary><PostLinkText text={firstSlideSummary} /></p>
              ) : !hasPoster ? (
                fallbackText
              ) : null}
            </div>
          </section>
        </HomePostSlides>
      ) : poster}
      {mode === "browse" && (preview || engagement || quickApply) && (
        <div className={styles.browseReactions}>{reactions}</div>
      )}
      <div
        ref={sourceCopyRef}
        className={styles.sourceCopy}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Focus long post text to scroll it with the keyboard.
        tabIndex={mode === "browse" ? 0 : undefined}
        data-scroll-within-post={mode === "browse" || undefined}
        onScroll={
          mode === "browse"
            ? (event) => {
                if (!projectsExpanded && !expandGuarded.current && event.currentTarget.scrollTop > 12) {
                  expandProjectsSmooth();
                }
              }
            : undefined
        }
      >
        <div className={styles.sourceCopyInner}>
        {mode !== "browse" && (
          <>
            {postHeading}
            {postTopicsBlock ?? <div className={styles.tagSpace} />}
          </>
        )}
        {summary && !firstSlideSummary && (mode !== "browse" || (hasPoster && caption && caption !== summary)) && (
          <p className={styles.summary} data-post-summary><PostLinkText text={summary} /></p>
        )}
        {observedState}
        {mode === "browse" && (
          <>
            {error && !detail && (
              <ErrorState title="Post unavailable" detail={error} onRetry={onRetry} />
            )}
            {plansSection}
          </>
        )}
        </div>
        {mode === "review" ? (
          <div className={styles.reviewActions}>
            <button
              type="button"
              aria-label="Pass"
              title="Pass"
              onClick={() => onAdvance?.()}
            >
              <X size={21} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Like"
              title="Like"
              disabled={!demo && (!engagement || readOnly)}
              onClick={() => void reviewLike()}
            >
              <Heart size={21} aria-hidden="true" />
            </button>
            {likeError && <p role="alert">{likeError}</p>}
          </div>
        ) : mode !== "browse" && (preview || engagement) && reactions}
        {mode === "snap" && (
          <button
            type="button"
            className={styles.snapHandle}
            aria-label="Open insights and projects"
            title="Insights and projects"
            aria-haspopup="dialog"
            aria-controls={`${uid}-details`}
            onClick={openSnapDetails}
            onPointerDown={(event) => {
              if (event.pointerType === "mouse") return;
              sheetGesture.current = event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerUp={(event) => {
              if (
                sheetGesture.current !== null &&
                sheetGesture.current - event.clientY > 24
              )
                openSnapDetails();
              sheetGesture.current = null;
            }}
            onPointerCancel={() => {
              sheetGesture.current = null;
            }}
          >
            <MessageSquareText size={21} aria-hidden="true" />
          </button>
        )}
        {!mode && (
          <button
            type="button"
            className={styles.mobileCue}
            onClick={() => scrollTo(`${uid}-insights`)}
          >
            Scroll for insights <ChevronDown size={17} aria-hidden="true" />
          </button>
        )}
      </div>
      {!mode && <div className={styles.desktopNext}>{next}</div>}
    </section>
  );
  const insightsSection = (
    <section
      id={`${uid}-insights`}
      className={styles.insights}
      data-feed-column="insights"
      aria-label={`Insights for ${title}`}
    >
      {!mode && (
        <div className={styles.mobileContext}>
          <Thumbnail
            render={renderThumbnail}
            candidates={candidates}
            kind={post.kind}
            demo={demo}
            resolve={thumbnailResolver}
          />
          <div>
            <h3>{title}</h3>
            <small>{topics.slice(0, 2).map(postTopicName).join(" · ")}</small>
          </div>
        </div>
      )}
      <div className={styles.sectionHeading}>
        <h2>Insights</h2>
        {detail && active && <span>{insights.length}</span>}
      </div>
      <div className={styles.insightList}>
        {preview && (!detail || !active) ? (
          <div className={styles.noProjects}>
            <p>Keep exploring with your own library.</p>
            <button
              type="button"
              className="button"
              onClick={preview.onContinue}
            >
              Continue setup
            </button>
          </div>
        ) : error && active && !detail ? (
          <ErrorState
            title="Insights unavailable"
            detail={error}
            onRetry={onRetry}
            action={<a href={sourceHref}>Open post</a>}
          />
        ) : !detail ? (
          <FeedSkeleton label="Insights load as this post approaches" />
        ) : mode && insights.length ? (
          <PostInsightStrip
            insights={insights}
            selected={expandedInsight?.id}
            onSelect={(id) => {
              const isOpen = expandedInsight?.id === id;
              if (!isOpen) preview?.onProof?.("insight");
              setSelected(isOpen ? "closed" : id);
            }}
            renderFrame={(id) =>
              demo ? (
                <ImageView
                  render={renderImage}
                  src={`/product/${id}.webp`}
                  alt=""
                  fill
                  sizes="190px"
                  className={styles.demoInsightFrame}
                />
              ) : (
                <Thumbnail
                  render={renderThumbnail}
                  candidates={[id]}
                  kind="upload"
                  resolve={preview?.resolveEvidenceFrame}
                />
              )
            }
            evidence={(item) =>
              preview ? (
                item.frame && preview.resolveEvidenceFrame ? (
                  <a
                    href={preview.resolveEvidenceFrame(item.frame.id)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => preview.onProof?.("frame")}
                  >
                    View source frame
                  </a>
                ) : (
                  preview.evidence
                )
              ) : item.frame ? (
                onViewFrame ? (
                  <button
                    type="button"
                    className={styles.frameAction}
                    onClick={() => {
                      if (item.frame) onViewFrame(item.frame);
                    }}
                  >
                    <ImageIcon size={17} aria-hidden="true" />
                    View source frame
                  </button>
                ) : (
                  <a
                    href={
                      demo
                        ? `/product/${item.frame.id}.webp`
                        : `/api/evidence/${encodeURIComponent(item.frame.id)}?inline=true`
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    View source frame
                  </a>
                )
              ) : item.hasTranscript ? (
                <a href={`${sourceHref}#source-transcript`}>View transcript</a>
              ) : null
            }
          />
        ) : insights.length ? (
          insights.map((item) => {
            const open = expandedInsight?.id === item.id;
            return (
              <article
                key={item.id}
                className={styles.insight}
                data-selected={open}
                data-insight-id={item.id}
              >
                <InsightCardControl
                  title={item.title ?? item.claim}
                  subtitle={open ? "" : item.claim}
                  icon={insightPresentation(item).icon}
                  expanded={open}
                  aria-controls={`${uid}-${item.id}`}
                  onClick={() => setSelected(open ? "closed" : item.id)}
                >
                  <SettingsPanel
                    title="Insight evidence"
                    triggerLabel={`Evidence for ${item.title ?? item.claim}`}
                    trigger={<MoreHorizontal size={20} aria-hidden="true" />}
                  >
                    <p>{item.claim}</p>
                    {evidence ? (
                      evidence
                    ) : preview ? (
                      preview.evidence
                    ) : (
                      <a href={sourceHref}>
                        View source evidence and transcript
                      </a>
                    )}
                  </SettingsPanel>
                </InsightCardControl>
                <div
                  id={`${uid}-${item.id}`}
                  hidden={!open}
                  className={styles.claim}
                >
                  <p>{item.claim}</p>
                </div>
              </article>
            );
          })
        ) : (
          <p className={styles.note}>
            No insights are available for this version.
          </p>
        )}
      </div>
      <button
        type="button"
        className={styles.mobileApply}
        onClick={() => scrollTo(`${uid}-plans`)}
      >
        Apply to a project <ArrowDown size={16} aria-hidden="true" />
      </button>
    </section>
  );
  const plansSection = (
    <section
      id={`${uid}-plans`}
      className={styles.plans}
      data-feed-column="plans"
      aria-label={`Project plans for ${title}`}
    >
      {!mode && (
        <div className={styles.mobileContext}>
          <button
            type="button"
            aria-label="Back to insights"
            onClick={() => scrollTo(`${uid}-insights`)}
          >
            <ChevronDown size={20} aria-hidden="true" />
          </button>
          <Thumbnail
            render={renderThumbnail}
            candidates={candidates}
            kind={post.kind}
            demo={demo}
            resolve={thumbnailResolver}
          />
          <div>
            <h3>{title}</h3>
            <small>{topics.slice(0, 2).map(postTopicName).join(" · ")}</small>
          </div>
        </div>
      )}
      <div className={styles.sectionHeading}>
        {mode !== "browse" && <h2>Apply to a project</h2>}
        {!mode && (
          <SettingsPanel
            title="Project options"
            triggerLabel={`Project options for ${title}`}
          >
            <p>Each proposal considers all insights from this post.</p>
            {preview ? (
              <p>
                A project is a product, business or codebase you are working on.
              </p>
            ) : (
              <a
                className="button"
                href={demo ? "/demo?view=projects" : `${base}/projects`}
              >
                Manage projects
              </a>
            )}
          </SettingsPanel>
        )}
      </div>
      <div className={styles.planList}>
        {projectPanel !== undefined ? (
          projectPanel
        ) : preview ? (
          <div className={`${styles.noProjects} ${styles.previewPlan}`}>
            <FolderGit2 size={28} aria-hidden="true" />
            <h3>Put the idea to work</h3>
            <p>
              A plan connects the useful ideas in this post to a change you
              could make. You can discuss and edit it before acting.
            </p>
          </div>
        ) : !detail ? (
          <FeedSkeleton label="Project plans load with this post" />
        ) : mode ? (
          <>
            {projectComposer ?? <a href={demo ? "/demo?view=projects" : `${base}/projects`}>
                {allProjects.length ? "Manage projects" : "Connect a project"}
              </a>}
            {proposals.length > 0 && !(mode === "browse" && !demo && projectComposer) && (
              <>
                <h3>Proposals</h3>
                {proposals.map((proposal) => (
                <Artifact
                  render={renderProposal}
                  key={proposal.id}
                  proposal={proposal}
                  presentation="feed"
                  chatOnly={mode === "browse" && !demo}
                  enabled={mode === "browse" && !demo && active}
                  readOnly={readOnly}
                  call={call}
                  open={openPlan === proposal.id}
                  onOpenChange={(open) =>
                    setExpandedPlan(open ? proposal.id : null)
                  }
                  href={
                    demo
                      ? `/demo?proposal=${proposal.id}`
                      : `${base}/proposals/${proposal.id}`
                  }
                />
                ))}
              </>
            )}
          </>
        ) : (
          <>
            {proposals.map((proposal) => (
              <Artifact
                render={renderProposal}
                key={proposal.id}
                proposal={proposal}
                call={call}
                enabled={!demo}
                readOnly={readOnly}
                open={openPlan === proposal.id}
                onOpenChange={(open) =>
                  setExpandedPlan(open ? proposal.id : null)
                }
                fit={
                  detail.suggestions.items.find(
                    (project) => project.id === proposal.projectId,
                  )?.fit
                }
                href={
                  demo
                    ? `/demo?proposal=${proposal.id}`
                    : `${base}/proposals/${proposal.id}`
                }
              />
            ))}
            {insight &&
              analysisVersionId &&
              recommendations.map((project) => (
                <div className={styles.draftOption} key={project.id}>
                  <span className={styles.draftIcon}>
                    {renderProjectMark?.({
                      name: project.name,
                      repositoryId: !demo && !localPreview ? project.id : undefined,
                    }) ?? (projectLabel(project.name) === "VibeScroll" ? (
                      <ImageView
                        render={renderImage}
                        src="/icon.svg"
                        alt=""
                        width={29}
                        height={29}
                      />
                    ) : (
                      <FolderGit2 size={21} aria-hidden="true" />
                    ))}
                  </span>
                  <ProjectProposalComposer
                    key={`${post.id}:${analysisVersionId}:${project.id}`}
                    organizationId={organizationId}
                    sourceId={post.id}
                    analysisVersionId={analysisVersionId}
                    insight={{
                      ...insight,
                      title: insight.title ?? insight.claim,
                    }}
                    insights={insights}
                    sourceTitle={title}
                    projects={[
                      { id: project.id, name: projectLabel(project.name) },
                    ]}
                    suggestions={[
                      { ...project, name: projectLabel(project.name) },
                    ]}
                    disabled={readOnly || demo || !canApply}
                    showRepositoryIcons={!!renderProjectMark && !demo && !localPreview}
                    call={call}
                    onSaved={onRetry}
                    onPreferencesChange={onRetry}
                  />
                  <ChevronRight
                    size={18}
                    className={styles.draftArrow}
                    aria-hidden="true"
                  />
                </div>
              ))}
            {!proposals.length && !recommendations.length && (
              <div className={styles.noProjects}>
                <FolderGit2 size={24} aria-hidden="true" />
                <p>Connect a project to start a plan.</p>
                <a href={demo ? "/demo?view=projects" : `${base}/projects`}>
                  Choose a project
                </a>
              </div>
            )}
          </>
        )}
      </div>
      {!mode && <div className={styles.mobileNext}>{next}</div>}
    </section>
  );
  return (
    <article
      id={`feed-post-${post.id}`}
      ref={article}
      className={styles.post}
      data-feed-post={post.id}
      data-loaded={!!detail}
      data-feed-layout={mode}
      data-feed-current={current}
      hidden={skipped || (mode === "review" && !current)}
      onClickCapture={
        onNavigate
          ? (event) => {
              const anchor = (event.target as Element).closest("a");
              if (anchor && event.currentTarget.contains(anchor)) {
                event.preventDefault();
                onNavigate(anchor.getAttribute("href") ?? sourceHref);
              }
            }
          : undefined
      }
    >
      <div className={styles.columns} data-feed-columns>
        <div className={styles.readingPane} data-feed-reading-pane>
          {sourceSection()}
          {!mode && insightsSection}
        </div>
        {mode === "snap" ? (
          <dialog
            ref={snapDetails}
            id={`${uid}-details`}
            className={styles.snapDetails}
            aria-label="Post insights and projects"
          >
            <div className={styles.snapSheet}>
              <header className={styles.snapSheetTop}>
                <button
                  type="button"
                  aria-label="Close insights and projects"
                  onClick={() => snapDetails.current?.close()}
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse") return;
                    sheetGesture.current = event.clientY;
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }}
                  onPointerUp={(event) => {
                    if (
                      sheetGesture.current !== null &&
                      event.clientY - sheetGesture.current > 24
                    )
                      snapDetails.current?.close();
                    sheetGesture.current = null;
                  }}
                  onPointerCancel={() => {
                    sheetGesture.current = null;
                  }}
                >
                  <span aria-hidden="true" />
                  <X size={20} aria-hidden="true" />
                </button>
              </header>
              {insightsSection}
              {plansSection}
            </div>
          </dialog>
        ) : mode === "browse" ? null : mode ? (
          <div className={styles.modeDetails}>
            {insightsSection}
            {plansSection}
          </div>
        ) : (
          plansSection
        )}
      </div>
      {!mode && <SettingsPanel
        title="Post settings"
        triggerLabel="Post settings"
        variant="post"
        trigger={false}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      >
        <section
          className="post-settings-group"
          aria-label="Source and evidence"
        >
          <h3>Source and evidence</h3>
          <div className="post-settings-links">
            {detail?.url && (
              <a href={detail.url} target="_blank" rel="noopener noreferrer">
                <ArrowUpRight size={18} aria-hidden="true" />
                <span>
                  <strong>Original post</strong>
                  <small>Open on the source platform</small>
                </span>
              </a>
            )}
            {preview ? (
              preview.evidence
            ) : (
              <>
                <a href={`${sourceHref}#post-settings-evidence`}>
                  <FileText size={18} aria-hidden="true" />
                  <span>
                    <strong>Source evidence</strong>
                    <small>Transcript, caption and saved frames</small>
                  </span>
                </a>
                <a href={`${sourceHref}#post-settings`}>
                  <Settings2 size={18} aria-hidden="true" />
                  <span>
                    <strong>Analysis and post controls</strong>
                    <small>Versions, categories, privacy and processing</small>
                  </span>
                </a>
              </>
            )}
          </div>
        </section>
      </SettingsPanel>}
    </article>
  );
}

type ThumbnailProps = {
  candidates: string[];
  kind: string;
  demo?: boolean;
  priority?: boolean;
  ambient?: boolean;
  resolve?: (id: string) => string;
  fallback?: ReactNode;
};
function Thumbnail({
  render,
  ...props
}: ThumbnailProps & { render?: (props: ThumbnailProps) => ReactNode }) {
  return (
    render?.(props) ?? (
      <span className="source-thumb" aria-hidden="true">
        <Video size={28} />
      </span>
    )
  );
}
type ImageProps = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  sizes?: string;
  className?: string;
};
function ImageView({
  render,
  ...props
}: ImageProps & { render?: (props: ImageProps) => ReactNode }) {
  return render?.(props) ?? <Video size={28} aria-hidden="true" />;
}
type ArtifactProps = ComponentProps<typeof ProposalArtifactCore>;
function Artifact({
  render,
  ...props
}: ArtifactProps & { render?: (props: ArtifactProps) => ReactNode }) {
  return render?.(props) ?? <ProposalArtifactCore {...props} />;
}
function FeedSkeleton({ label }: { label: string }) {
  return (
    <output className={styles.skeleton} aria-label={label}>
      <span />
      <span />
      <span />
    </output>
  );
}
