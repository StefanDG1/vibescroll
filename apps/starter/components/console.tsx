"use client";
import { postTopics } from "@/lib/project-suggestions";
import { ProjectProposalComposer, type ApplyToPost } from "./project-proposal-composer";
import { PostEngagement } from "./post-engagement";
import { usePostReaction } from "./use-post-reaction";
import { StandaloneProposal } from "./standalone-proposal";
import { PreparedAnalysisControl } from "./prepared-analysis-control";
import { PostMediaCarousel, PostOriginals } from "./post-source-media";
import { PostInsightReader } from "./post-insight-reader";
import { PostInsightStrip } from "./post-insight-strip";
import { feedInsightEvidence, orderedFeedMedia, postTopicName, type FeedEngagement, type FeedProposal } from "@/lib/home-feed";
import { SettingsPanel } from "./settings-panel";
import { useDialogBackdrop } from "../lib/use-dialog-backdrop";
import { useState, useEffect, useLayoutEffect, useRef, useEffectEvent, useId } from "react";
import { useRouter } from "next/navigation";
import {
  redirectForAuthentication,
  SignInRedirect,
} from "../lib/authentication";
import { usePolling } from "@/lib/use-polling";
import { useSourceLive, usePostsLive } from "@/lib/use-source-live";
import { isCloudObservedMedia } from "../../../packages/social/contracts";
import {
  postDisplayTitle,
  defaultLinkTitle,
} from "../../../packages/sources/display";
import { classifySourceUrl } from "../../../packages/sources/classify";
import { clipboardPostLink, clipboardSaveEnabled, cloudAcceptsLink } from "../lib/clipboard-capture";
import { socialCitation } from "../../../packages/social/analysis";
import {
  WorkCloudText,
  PersistedWorkCloudHandoff,
  workCloudHandoffKey,
} from "./work-cloud-text";
import { AccountConnections } from "./account-connections";
import { AccountComputers } from "./account-computers";
import { AccountOverview } from "./account-overview";
import { AccountBack } from "./account-layout";
import {
  RecordedWorkOutcomes,
  WorkActivity,
  WorkLoading,
  WorkNavigation,
  WorkProjects,
  WorkProposals,
  WorkStatus,
  WorkTasks,
  hasUnreadWorkActivity,
  isWorkView,
} from "./work-screens";
import { workDate } from "../lib/work-presentation";
import { AssistantIntakeStatus } from "./assistant-intake-status";
import { UsageSummary } from "./usage-summary";
import { ProOfferSummary } from "./pro-offer-summary";
import { TrendsDashboard } from "./trends-dashboard";
import { RecentSaveActivity } from "./recent-save-activity";
import { usageOverview } from "../../../packages/billing/usage-overview";
import {
  sourceEvidenceFrames,
  cloudCitationForDisplay,
} from "../../../packages/media/cloud-frames";
import Link from "next/link";
import Image from "next/image";
import {
  Home,
  Library,
  GitBranch,
  Plug,
  Plus,
  Video,
  FileEdit,
} from "./icons/iconoir";
import {
  Inbox,
  FileCheck2,
  GitPullRequest,
  Gauge,
  Laptop,
  ShieldCheck,
  CreditCard,
  Loader2,
  Check,
  Clipboard,
  ChevronDown,
  ExternalLink,
  Search,
  X,
  ArrowLeft,
} from "lucide-react";
import {
  AccountMenu,
  ProfileAvatar,
  type AccountProfile,
} from "./account-menu";
import { KnowledgeLibrary, LibrarySections } from "./knowledge-library";
import { LibrarySkeleton, PostsListPlaceholder } from "./library-skeleton";
import { LibraryScan } from "./library-scan";
import { Improvements } from "./improvements";
import { NoticeToast } from "./notice-toast";
import { TeamKnowledgeSharing } from "./team-knowledge-sharing";
import { SharedKnowledge } from "./shared-knowledge";
import { PrivateLibrary } from "./private-library";
import { HomeFeed } from "./home-feed";
import { NavigationIcon } from "./navigation-icon";
import { useWorkspaceNotificationAlerts } from "./workspace-notification-alerts";
import { defaultPostsStatus, publishedAfterFor, uploadDateFilter } from "@/lib/post-list-filters";
import { rememberSeenPost } from "@/lib/feed-continuity";
import { PostThumbnail } from "./post-thumbnail";
import { postThumbnailCandidates } from "../../../packages/sources/thumbnail";
import { motion } from "motion/react";
import { useInterfaceMotion } from "./motion-preference";
import { mobileNavigationGroup } from "@/lib/mobile-navigation";
import { clearLibraryPlaces } from "@/lib/library-place";
import { workspaceReadDenied } from "@/lib/workspace-access";
import { libraryPageAfterContext } from "@/lib/library-sources";
import { ProposalTrail } from "./proposal-trail";
import { ProposalWorkObservations } from "./proposal-work-observations";
import { AppTheme } from "./app-theme";
import { downloadText } from "@/lib/download";
import { RepositoryChecklist, BusinessContext } from "./repository-checklist";
import { PlanEditor } from "./plan-editor";
import { ChoiceSelect } from "./choice-select";
import { PostCategoryPicker } from "./post-category-picker";
import { policyRelease } from "../../../packages/policy/publication";
import { EvidenceViewer } from "./evidence-viewer";
import { AnalysisReview } from "./analysis-review";
import { AnalysisHistory } from "./analysis-history";
import { CloudCatalogContribution } from "./cloud-catalog-controls";
import { TaskRuntimePicker } from "./task-runtime-picker";
import { SourceAcquisitionPanel } from "./source-acquisition-panel";
import { SourceProgressPanel } from "./source-progress";
import { ErrorState } from "./assistant-elements/error-state";
import {
  sourceProgress,
  sourceProgressDeadline,
} from "../../../packages/sources/progress";
import { TypedSourceEvidence } from "./typed-source-evidence";
import { PublicKnowledgePanel } from "./public-knowledge-panel";
import { SavedPublicSource } from "./saved-public-source";
import { PublicSaveContinuation } from "./public-save-continuation";
import {
  availableProcessingCredits,
  cloudExecutionEstimate,
} from "../../../packages/plans/execution-quote";
import { reviewedPlan } from "../../../packages/plans/editor";
import { rejectAnalytics } from "./consent";
import { AccountPrivacy } from "./account-privacy";
import { track } from "@/lib/analytics";
import {
  productAnalyticsEvent,
  createJourneyMeasurements,
} from "@/lib/analytics-events";
import type { ImportPreview } from "../../../packages/instagram-import";
type Initial = {
  workspaceSlice?:
    | "source"
    | "proposal"
    | "library"
    | "activity"
    | "capture"
    | "connections"
    | "usage"
    | "projects"
    | "plans";
  compact?: boolean;
  role?: string;
  privateLibrary?: boolean;
  sharedKnowledge?: { items: any[]; next: string | null };
  selectedSharedKnowledge?: any;
  sharedKnowledgeError?: string;
  workspaceName?: string;
  aiPreference?: {
    preferChatGPTPlan: boolean;
    hostedStatus: string;
    active: boolean;
    personalAlphaEnabled?: boolean;
    linkAnalysisEnabled?: boolean;
    cloudAnalysisEnabled?: boolean;
    preparedAnalysisEnabled?: boolean;
    processingRoute?: "local" | "cloud" | "save_only" | "work_cloud" | null;
    workCloud?: {
      available: boolean;
      configured: boolean;
      grantId: string | null;
      grantVersion: number | null;
    } | null;
  };
  sources: any[];
  selectedSource?: any;
  projectSuggestions?: import("../lib/project-suggestions").ProjectSuggestions;
  recentPosts?: import("convex/server").FunctionReturnType<
    typeof import("../../../convex/_generated/api").api.posts.recent
  >;
  selectedProposal?: any;
  categories?: {
    key: string;
    name: string;
    count: number;
    level?: string;
    parents?: string[];
  }[];
  libraryNext?: string | null;
  repositories: any[];
  projects?: { _id: string; name: string; description: string }[];
  proposals: any[];
  runs: any[];
  notifications: any[];
  usage: any;
  devices?: any[];
  connections?: { provider: string; status: string; updatedAt: number }[];
  measured?: number;
  githubChoices?: { id: number; fullName: string; installationId: number }[];
  customerRoutes?: {
    status: string;
    models: { id: string; version: string; maxProviderUsdCents: number }[];
    execution?: {
      localReady: boolean;
      cloudReady: boolean;
      computeReservationCredits?: number;
      creditsPerSecond?: number;
    };
  };
};
const id = (o: any) => o._id ?? o.id;
const label = (s: string) =>
  s === "needs_upload" ? "source not retrieved" : s.replaceAll("_", " ");
const calendarDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const calendarDateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});
const blankPlan = {
  scope: "",
  nonGoals: [],
  files: [{ path: "", isNew: true }],
  steps: [""],
  tests: [""],
  risks: [],
  rollout: "",
  rollback: "",
  unknowns: [],
};
const Button = ({
  children,
  onClick,
  primary = false,
  disabled = false,
  busy = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) => (
  <button
    type="button"
    disabled={busy || disabled}
    aria-busy={busy || undefined}
    className={primary ? "primary" : "secondary"}
    onClick={onClick}
  >
    {busy && <Loader2 className="spinner" size={16} aria-hidden="true" />}
    {children}
  </button>
);

function SourceThumbnail({
  source,
  demo,
  priority = false,
}: {
  source: any;
  demo: boolean;
  priority?: boolean;
}) {
  return (
    <PostThumbnail
      candidates={postThumbnailCandidates(source)}
      kind={source.kind}
      demo={demo}
      priority={priority}
    />
  );
}
function matchedExcerpt(excerpt: string, query: string) {
  const words = [...new Set((query.match(/[\p{L}\p{N}]+/gu) ?? [])
    .map((word) => word.toLowerCase())
    .filter((word) => word.length >= 3))].slice(0, 10);
  if (!words.length) return excerpt;
  const parts = excerpt.split(new RegExp(`(${words.join("|")})`, "giu"));
  return parts.map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part);
}

const postsReturnKey = "vibescroll:posts-return";
type PostsReturnPosition = {
  href: string;
  top: number;
  postId: string;
  shown: number;
  recordedAt: number;
};

function getPostsReturnPosition(): PostsReturnPosition | undefined {
  try {
    const position: PostsReturnPosition | null = JSON.parse(
      sessionStorage.getItem(postsReturnKey) ?? "null",
    );
    if (position && Date.now() - position.recordedAt < 30 * 60_000)
      return position;
  } catch {
    // Session storage can be unavailable in private browsing.
  }
}

export function Console({
  profile,
  compactHomePreview = false,
  localSnapshot = false,
  demo = false,
  readOnly = false,
  canSuggestCategories = false,
  canRepairEvidence = false,
  initial,
  organizationId,
  initialView = "home",
  initialReviewDraftId,
  initialSharedDraft = "",
  initialSearch = "",
  initialFilter = "",
  initialCategory = "",
  initialSort = "newest",
  initialUploaded = "",
  viewerId,
  initialSource = null,
  demoState = "ready",
  publicEdition,
  publicVersion,
}: {
  profile?: AccountProfile;
  compactHomePreview?: boolean;
  localSnapshot?: boolean;
  demo?: boolean;
  readOnly?: boolean;
  canSuggestCategories?: boolean;
  canRepairEvidence?: boolean;
  initial: Initial;
  organizationId: string;
  initialView?: string;
  initialReviewDraftId?: string;
  initialSharedDraft?: string;
  initialSearch?: string;
  initialFilter?: string;
  initialCategory?: string;
  initialSort?: string;
  initialUploaded?: string;
  viewerId?: string;
  initialSource?: any;
  demoState?: "ready" | "loading" | "error" | "empty";
  publicEdition?: string;
  publicVersion?: number;
}) {
  const [accessAvailable, setAccessAvailable] = useState(true);
  const captureAccess = useRef(true);
  const [journey] = useState(() => createJourneyMeasurements(track));
  const captureOrigin = useRef<HTMLElement | null>(null);
  const captureDraft = useRef<string | null>(null);
  const captureStart = useRef<"url" | "import">("url");
  const captureGeneration = useRef({ value: 0 });
  const [captureOffer, setCaptureOffer] = useState("");
  const [captureOptions, setCaptureOptions] = useState<Pick<Initial, "devices" | "aiPreference">>();
  const [captureOptionsError, setCaptureOptionsError] = useState("");
  const [captureRetry, setCaptureRetry] = useState(0);
  const router = useRouter(),
    [data, setData] = useState(initial),
    [view, setView] = useState(
      initialView === "account"
        ? "menu"
        : initialView === "plans"
          ? "proposals"
          : initialView,
    ),
    [libraryShowsPosts, setLibraryShowsPosts] = useState(
      (demo && demoState !== "ready") ||
        Boolean(initialSearch || initialFilter || initialCategory || initialUploaded || initialSort !== "newest"),
    ),
    [selected, setSelected] = useState<any>(initialSource),
    [search, setSearch] = useState(initialSearch),
    [filter, setFilter] = useState(initialFilter),
    [category, setCategory] = useState(initialCategory),
    [sort, setSort] = useState(initialSort),
    [uploaded, setUploaded] = useState(initialUploaded),
    [notice, setNotice] = useState(""),
    [noticeKind, setNoticeKind] = useState<"info" | "success" | "error">(
      "info",
    ),
    [busy, setBusy] = useState(false),
    [loadingView, setLoadingView] = useState(false),
    [viewError, setViewError] = useState(false),
    [libraryLoading, setLibraryLoading] = useState(
      (demo && demoState === "loading") ||
        (!demo && initial.libraryNext === undefined &&
          (initial.compact || initial.workspaceSlice === "library")),
    ),
    [libraryError, setLibraryError] = useState(
      demo && demoState === "error"
        ? "Synthetic request failure. Your library could not be loaded."
        : "",
    ),
    [captureOpen, setCaptureOpen] = useState(
      !readOnly && Boolean(initialSharedDraft),
    ),
    [planText, setPlanText] = useState(JSON.stringify(blankPlan, null, 2)),
    [libraryPreferencesOpen, setLibraryPreferencesOpen] = useState(false);
  const [homeData, setHomeData] = useState<Initial | null>(
    initialView === "home" ? initial : null,
  );
  const viewGeneration = useRef(0);
  const homePreview = useRef(compactHomePreview);
  const firstView = useRef(true);
  const loadedView = useRef(view);
  const visitedViews = useRef(new Map<string, Initial>());
  const { notify, clearAlerts } = useWorkspaceNotificationAlerts(
    viewerId && !demo && !localSnapshot ? `${viewerId}:${organizationId}` : undefined,
  );
  const captureDialog = useRef<HTMLDialogElement>(null);
  const captureBackdrop = useDialogBackdrop(() => setCaptureOpen(false));
  const [sharedDraft, setSharedDraft] = useState(initialSharedDraft);
  const libraryRequest = useRef(0);
  const expandedLibrary = useRef(false);
  const libraryAbort = useRef<AbortController | null>(null);
  const postsEnd = useRef<HTMLDivElement>(null);
  const automaticPage = useRef<{ query: string; top: number; count: number; prefill: number } | null>(null);
  const [pagingError, setPagingError] = useState(false);
  const libraryPage = useRef<{
    query: string;
    sources: Initial["sources"];
    libraryNext: Initial["libraryNext"];
  } | null>(
    initial.libraryNext === undefined
      ? null
      : {
          query: new URLSearchParams({
            q: initialSearch,
            state: initialFilter,
            category: initialCategory,
            sort: initialSort,
            uploaded: initialUploaded,
          }).toString(),
          sources: initial.sources,
          libraryNext: initial.libraryNext,
        },
  );
  const refreshFlight = useRef<Promise<Initial | undefined> | null>(null);
  const recordReturn = useEffectEvent((hiddenAt: number) => {
    const destination = view === "proposals" ? "plans" : view;
    if (
      !["library", "projects", "source", "plans"].includes(destination) ||
      (!data.sources.some((s) => s.state === "ready") && !data.proposals.length)
    )
      return;
    journey.returned(
      `${organizationId}:${destination}:${hiddenAt}`,
      destination,
      new Date(hiddenAt).toDateString() === new Date().toDateString()
        ? "same_day"
        : "later_day",
    );
  });
  useEffect(() => {
    if (demo) return;
    let hiddenAt = 0;
    const changed = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= 60000) {
        recordReturn(hiddenAt);
        hiddenAt = 0;
      }
    };
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, [demo, organizationId]);
  const showingPosts =
    view === "posts" || (view === "library" && libraryShowsPosts);
  const libraryQuery = new URLSearchParams({
    q: search, state: filter, category, sort, uploaded,
  }).toString();
  const hasLibraryPage = libraryPage.current?.query === libraryQuery;
  const awaitingFirstLibraryPage =
    demo ? libraryLoading : !hasLibraryPage && !libraryError;
  function updatePostsQuery(key: string, value: string) {
    const url = new URL(location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    history.replaceState(null, "", url);
  }
  function clearPostsFilters() {
    setSearch("");
    setFilter(view === "posts" ? defaultPostsStatus : "");
    setCategory("");
    setSort("newest");
    setUploaded("");
    const url = new URL(location.href);
    for (const key of ["q", "state", "category", "sort", "uploaded"])
      url.searchParams.delete(key);
    history.replaceState(null, "", url);
  }
  async function loadLibrary(append = false) {
    if (demo) {
      setLibraryError("");
      return;
    }
    if (
      append &&
      (!data.libraryNext ||
        libraryAbort.current ||
        libraryPage.current?.query !== libraryQuery)
    )
      return;
    expandedLibrary.current = append;
    const generation = ++libraryRequest.current;
    libraryAbort.current?.abort();
    const abort = new AbortController();
    libraryAbort.current = abort;
    setLibraryLoading(true);
    setLibraryError("");
    setPagingError(false);
    try {
      const q = new URLSearchParams(libraryQuery);
      if (append && data.libraryNext) q.set("cursor", data.libraryNext);
      const response = await fetch(`/api/library/${organizationId}?${q}`, {
        cache: "no-store",
        signal: abort.signal,
      });
      if (workspaceReadDenied(response)) {
        if (generation === libraryRequest.current) clearAccess();
        throw new Error("Your library could not be loaded. Sign in again.");
      }
      if (!response.ok)
        throw new Error("Your library could not be loaded. Try again.");
      const result = await response.json();
      if (generation !== libraryRequest.current) return;
      const previous = libraryPage.current;
      const sources = append && previous?.query === libraryQuery
        ? previous.sources
        : [];
      const existing = new Set(sources.map(id));
      const nextPage = {
        query: libraryQuery,
        sources: [
          ...sources,
          ...result.items.filter((item: any) => {
            const key = id(item);
            if (existing.has(key)) return false;
            existing.add(key);
            return true;
          }),
        ],
        libraryNext: result.next !== data.libraryNext || !append ? result.next : null,
      };
      libraryPage.current = nextPage;
      setData((current) => ({
        ...current,
        sources: nextPage.sources,
        libraryNext: nextPage.libraryNext,
      }));
    } catch (error) {
      if (!abort.signal.aborted && generation === libraryRequest.current) {
        setPagingError(append);
        setLibraryError(
          error instanceof Error
            ? error.message
            : "Your library could not be loaded.",
        );
      }
    } finally {
      if (libraryAbort.current === abort) libraryAbort.current = null;
      if (generation === libraryRequest.current) setLibraryLoading(false);
    }
  }
  const loadLibraryFromEffect = useEffectEvent(() => loadLibrary());
  useEffect(() => {
    if (demo || !showingPosts) return;
    const alreadyLoaded = libraryPage.current?.query === libraryQuery;
    const timeout = setTimeout(() => {
      if (alreadyLoaded) {
        if (libraryAbort.current) return;
        setLibraryLoading(false);
        setLibraryError("");
        setPagingError(false);
        return;
      }
      void loadLibraryFromEffect();
    }, alreadyLoaded ? 0 : 160);
    return () => {
      clearTimeout(timeout);
      const request = libraryAbort.current;
      libraryAbort.current = null;
      request?.abort();
      // oxlint-disable-next-line react-hooks/exhaustive-deps -- Invalidate this asynchronous request generation on cleanup.
      libraryRequest.current++;
    };
  }, [
    demo,
    organizationId,
    view,
    showingPosts,
    libraryQuery,
  ]);
  const appendPosts = useEffectEvent(() => void loadLibrary(true));
  useEffect(() => {
    const sentinel = postsEnd.current;
    if (demo || !showingPosts || !sentinel || !data.libraryNext ||
        !hasLibraryPage || libraryLoading || libraryError) return;
    let lastY = window.scrollY;
    const tryNextPage = (initial = false) => {
      const top = window.scrollY;
      const previous = automaticPage.current?.query === libraryQuery
        ? automaticPage.current
        : null;
      const count = data.sources.length;
      const prefill = previous?.count === count ? previous.prefill : 0;
      const fitsViewport = document.documentElement.scrollHeight <= window.innerHeight + 2;
      const scrolledBeforeHydration = initial && !previous && top > 0;
      if (initial
        ? !scrolledBeforeHydration && (prefill >= 2 || (!fitsViewport && count >= 5))
        : top <= lastY) {
        lastY = top;
        return;
      }
      lastY = top;
      if (!initial && previous && top - previous.top < 60) return;
      const bounds = sentinel.getBoundingClientRect();
      if (bounds.top > window.innerHeight + 420 || bounds.bottom < 0) return;
      automaticPage.current = { query: libraryQuery, top, count, prefill: prefill + Number(initial) };
      appendPosts();
    };
    tryNextPage(true);
    const onScroll = () => tryNextPage();
    const onResize = () => tryNextPage(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [demo, showingPosts, data.libraryNext, data.sources.length, hasLibraryPage,
    libraryLoading, libraryError, libraryQuery]);
  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    const github = currentUrl.searchParams.get("github");
    if (!demo && ["connected", "failed"].includes(github ?? "")) {
      setNotice(
        github === "connected"
          ? "GitHub connected. Choose a repository."
          : "GitHub connection failed. Try linking again; your existing selections are unchanged.",
      );
      currentUrl.searchParams.delete("github");
      window.history.replaceState(null, "", currentUrl);
    }
    const draft = currentUrl.searchParams.get("draft");
    if (!demo && draft) {
      const url = new URL(window.location.href);
      url.searchParams.delete("draft");
      window.history.replaceState(null, "", url);
    }
  }, [demo]);
  useLayoutEffect(() => {
    if (!captureOpen) return;
    const previous = captureOrigin.current;
    const generation = captureGeneration.current;
    const dialog = captureDialog.current;
    dialog?.showModal();
    const controls = () =>
      [
        ...(dialog?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]',
        ) ?? []),
      ].filter((element) => element.getClientRects().length);
    const linkInput = dialog?.querySelector<HTMLInputElement>('input[name="url"]');
    (linkInput ?? controls()[0])?.focus();
    function keyboard(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setCaptureOpen(false);
      }
      if (event.key !== "Tab") return;
      const items = controls(),
        first = items[0],
        last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("keydown", keyboard);
      generation.value++;
      dialog?.close();
      const available = (element: HTMLElement | null) =>
        captureAccess.current &&
        element?.isConnected &&
        element !== document.body &&
        !element.matches(":disabled") &&
        element.getClientRects().length > 0;
      const target = available(previous)
        ? previous
        : [
            ...document.querySelectorAll<HTMLButtonElement>(
              ".rail-save, .mobile-save",
            ),
          ].find(available);
      target?.focus();
      captureOrigin.current = null;
    };
  }, [captureOpen]);
  function applyData(next: Initial, requestView = view) {
    captureAccess.current = true;
    setAccessAvailable(true);
    if (next.workspaceSlice === "library") {
      loadedView.current = requestView;
      setData((current) => ({
        ...current,
        ...next,
        ...libraryPageAfterContext(current),
      }));
      notify(next.notifications);
      return;
    }
    if (next.compact) {
      setHomeData(next);
      setData((current) => ({ ...current, notifications: next.notifications }));
      notify(next.notifications);
      return;
    }
    if (requestView === "home") setHomeData(next);
    if (!demo)
      for (const source of next.sources) {
        const old = data.sources.find((s) => id(s) === id(source));
        if (source.state === "ready" && old && old.state !== "ready")
          journey.ready(
            `${id(source)}:${source.generation}:${source.updatedAt}`,
            source.personalAnalysis?.state === "completed"
              ? "personal_chatgpt"
              : "included",
            source.coverage,
          );
      }
    loadedView.current = requestView;
    setData((current) => ({ ...next, workspaceName: current.workspaceName }));
    setSelected((current: any) => {
      if (!current) return null;
      // A request started for a different selection cannot overwrite a source
      // or proposal opened while that request was in flight.
      if (!selected || id(current) !== id(selected)) return current;
      if (view === "source")
        return next.selectedSource && id(next.selectedSource) === id(current)
          ? next.selectedSource
          : null;
      return (
        (next.selectedProposal && id(next.selectedProposal) === id(current)
          ? next.selectedProposal
          : null) ??
        next.proposals.find((p) => id(p) === id(current)) ??
        next.sources.find((s) => id(s) === id(current)) ??
        null
      );
    });
    notify(next.notifications);
  }
  function clearAccess() {
    clearAlerts();
    journey.clear();
    captureAccess.current = false;
    captureOrigin.current = null;
    setAccessAvailable(false);
    setCaptureOpen(false);
    try {
      clearLibraryPlaces(localStorage, organizationId);
    } catch {
      /* Access loss still clears all rendered data. */
    }
    viewGeneration.current++;
    libraryRequest.current++;
    libraryAbort.current?.abort();
    libraryPage.current = null;
    visitedViews.current.clear();
    setLibraryLoading(false);
    setLibraryError(
      "Your session or access changed. Sign in again to continue.",
    );
    setHomeData(null);
    setSelected(null);
    setData({
      sources: [],
      repositories: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: null,
    });
  }

  async function refreshData() {
    if (demo) return;
    if (refreshFlight.current) return refreshFlight.current;
    const request = (async () => {
      const next = await refreshWorkspace();
      if (next && showingPosts && !expandedLibrary.current) await loadLibrary();
      return next;
    })();
    refreshFlight.current = request;
    try {
      await request;
    } finally {
      refreshFlight.current = null;
    }
  }
  async function refreshWorkspace(requestView = view) {
    const generation = viewGeneration.current;
    const query = new URLSearchParams({
      view: requestView,
      q: search,
      state: filter,
      category,
      sort,
      uploaded,
    });
    if (view === "source" && selected) query.set("sourceId", id(selected));
    if (homePreview.current) query.set("homeMode", "compact");
    if (view === "proposal" && selected) query.set("proposalId", id(selected));
    if (requestView === "shared") {
      const selectedSharing = new URLSearchParams(window.location.search);
      const sharedGrantId = selectedSharing.get("grant");
      const sharedSourceId = selectedSharing.get("source");
      if (sharedGrantId && sharedSourceId) {
        query.set("sharedGrantId", sharedGrantId);
        query.set("sharedSourceId", sharedSourceId);
      }
    }
    const response = await fetch(`/api/workspace/${organizationId}?${query}`, {
      cache: "no-store",
    });
    if (
      response.ok &&
      !response.redirected &&
      response.headers.get("content-type")?.includes("application/json")
    ) {
      const next = await response.json();
      if (generation !== viewGeneration.current) return;
      applyData(next, requestView);
      return next as Initial;
    } else if (workspaceReadDenied(response)) {
      if (generation !== viewGeneration.current) return;
      clearAccess();
    } else if (generation === viewGeneration.current) {
      throw new Error("This view could not be loaded.");
    }
  }
  const refreshView = useEffectEvent(async () => {
    const generation = viewGeneration.current;
    try {
      if (refreshFlight.current) await refreshFlight.current;
      if (generation !== viewGeneration.current) return;
      await refreshWorkspace();
    } catch {
      if (generation === viewGeneration.current) setViewError(true);
    } finally {
      if (generation === viewGeneration.current) setLoadingView(false);
    }
  });
  useEffect(() => {
    viewGeneration.current++;
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    if (!demo) void refreshView();
  }, [view, demo]);
  function openCapture(kind: "url" | "import" = "url", readClipboard = true) {
    if ((readOnly && !demo) || !captureAccess.current || captureOpen) return;
    captureOrigin.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const generation = ++captureGeneration.current.value;
    captureStart.current = kind;
    setCaptureOptions(undefined);
    setCaptureOptionsError("");
    setCaptureOffer("");
    setNotice("");
    setCaptureOpen(true);
    if (!demo && kind === "url" && readClipboard && !localSnapshot && !captureDraft.current && !sharedDraft) {
      void clipboardPostLink(true).then((clipboard) => {
        if (captureGeneration.current.value === generation && captureAccess.current && clipboard)
          setCaptureOffer(clipboard);
      });
    }
  }
  const captureAccessLost = useEffectEvent(clearAccess);
  useEffect(() => {
    if (!captureOpen || demo) return;
    const read = new AbortController();
    void (async () => {
      try {
        const response = await fetch(`/api/workspace/${organizationId}?view=capture`, {
          cache: "no-store",
          signal: AbortSignal.any([read.signal, AbortSignal.timeout(8000)]),
        });
        if (read.signal.aborted) return;
        if (workspaceReadDenied(response)) {
          captureAccessLost();
          return;
        }
        if (!response.ok || !response.headers.get("content-type")?.includes("application/json"))
          throw new Error("Could not check analysis settings. Try again.");
        const next: Initial = await response.json();
        if (read.signal.aborted) return;
        if (next.workspaceSlice !== "capture")
          throw new Error("Could not check analysis settings. Try again.");
        if (next.role === "viewer") {
          setCaptureOptionsError("Your workspace role allows reading posts only.");
          return;
        }
        setCaptureOptions({ devices: next.devices, aiPreference: next.aiPreference });
      } catch {
        if (!read.signal.aborted)
          setCaptureOptionsError("Could not check analysis settings. Try again.");
      }
    })();
    return () => read.abort();
  }, [captureOpen, demo, organizationId, captureRetry]);
  const openCaptureFromLink = useEffectEvent(() => void openCapture("url", false));
  useEffect(() => {
    if (view !== "home" || demo || !accessAvailable || typeof location === "undefined") return;
    const url = new URL(location.href);
    if (url.searchParams.get("capture") !== "1") return;
    url.searchParams.delete("capture");
    history.replaceState(history.state, "", url);
    openCaptureFromLink();
  }, [accessAvailable, demo, view]);
  async function openProposal(proposalId: string) {
    if (demo) {
      setSelected(data.proposals.find((p) => id(p) === proposalId));
      setView("proposal");
      return;
    }
    const generation = viewGeneration.current;
    setBusy(true);
    try {
      const response = await fetch(
        `/api/workspace/${organizationId}?view=proposal&proposalId=${encodeURIComponent(proposalId)}`,
        { cache: "no-store" },
      );
      if (generation !== viewGeneration.current) return;
      if (workspaceReadDenied(response))
        clearAccess();
      if (
        !response.ok ||
        response.redirected ||
        !response.headers.get("content-type")?.includes("application/json")
      )
        throw new Error(
          "This idea is unavailable. Open the current review list.",
        );
      const next: Initial = await response.json();
      if (generation !== viewGeneration.current) return;
      if (!next.selectedProposal)
        throw new Error(
          "This idea is unavailable. Its evidence may have changed.",
        );
      applyData(next, "proposal");
      setSelected(next.selectedProposal);
      setView("proposal");
      journey.decision(
        `${id(next.selectedProposal)}:${next.selectedProposal.version}:${next.selectedProposal.updatedAt}`,
        next.selectedProposal.detail?.disposition,
      );
    } catch (error) {
      setNoticeKind("error");
      setNotice(
        error instanceof Error
          ? error.message
          : "This idea could not be loaded.",
      );
    } finally {
      setBusy(false);
    }
  }
  const home = homeData ?? data;
  const [visitedHome, setVisitedHome] = useState(view === "home");
  const homeScroll = useRef(0);
  if (view === "home" && !visitedHome) setVisitedHome(true);
  useEffect(() => {
    if (view !== "home") return;
    const frame = requestAnimationFrame(() => {
      if (homeScroll.current > 0)
        window.scrollTo({ top: homeScroll.current, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [view, organizationId]);
  const livePostIds = home.sources.slice(0, 20).map(id);
  usePostsLive(
    organizationId,
    livePostIds,
    !demo && ["home", "posts", "library"].includes(view),
    (posts) => {
      if (!posts) {
        void refreshData().catch(() =>
          setNotice("Post updates are temporarily unavailable."),
        );
        return;
      }
      const metadata = new Map<string, any>(posts.map((p: any) => [p._id, p]));
      const merge = (current: Initial) => ({
        ...current,
        sources: current.sources.flatMap((source: any) => {
          const next = metadata.get(id(source));
          if (!next) return livePostIds.includes(id(source)) ? [] : [source];
          return [
            {
              ...source,
              ...next,
              personalMedia: next.personalMedia
                ? { ...source.personalMedia, ...next.personalMedia }
                : source.personalMedia,
            },
          ];
        }),
      });
      setData(merge);
      setHomeData((current) => (current ? merge(current) : null));
    },
  );
  const processing =
    (view === "source" &&
      selected &&
      (["queued", "processing"].includes(selected.state) ||
        (!selected.personalAnalysis &&
          selected.workCloudSaveIntent?.analysisGeneration === undefined &&
          selected.workCloudSaveIntent?.generation === selected.generation &&
          selected.workCloudSaveIntent?.expiresAt > Date.now()))) ||
    data.sources.some(
      (s) =>
        ["queued", "processing"].includes(s.state) ||
        ["queued", "running"].includes(s.pendingAnalysisAttemptState),
    ) ||
    data.repositories.some((r) =>
      ["preparing", "drafting_context"].includes(r.status),
    ) ||
    data.runs.some((r) =>
      ["queued", "running", "publishing"].includes(r.state),
    );
  usePolling(
    refreshData,
    processing
      ? 15000
      : view === "source"
        ? selected?.sharedCloud
          ? 60000
          : null
        : 60000,
    !demo && view !== "connections",
    view === "source"
      ? `${organizationId}:source:${selected ? id(selected) : ""}`
      : organizationId,
    view !== "source" && !showingPosts,
  );
  const planIdentity = selected
    ? `${id(selected)}:${selected.planHash ?? (selected.planDraftVersion === selected.version ? (selected.planDraftKey ?? JSON.stringify(selected.planDraft ?? null)) : "")}`
    : "";
  const [editedPlanIdentity, setEditedPlanIdentity] = useState("");
  if (editedPlanIdentity !== planIdentity) {
    setEditedPlanIdentity(planIdentity);
    setPlanText(
      JSON.stringify(
        selected?.plan ??
          (selected?.planDraftVersion === selected?.version
            ? selected?.planDraft
            : undefined) ??
          blankPlan,
        null,
        2,
      ),
    );
  }
  async function call(operation: string, args: any, strict = false) {
    if (
      readOnly &&
      !demo &&
      ![
        "proposalDiscussion",
        "setupJourney",
        "acquisitionStatus",
        "publicOwn",
        "savedPublicDetail",
        "sourceRelationships",
        "postTrends",
        "postEngagementRead",
        "projectRecommendations",
      ].includes(operation)
    ) {
      setNotice(
        "Your viewer role allows reading. Ask a workspace owner to change your role before making changes.",
      );
      if (strict)
        throw new Error("Your current role cannot perform this operation.");
      return;
    }
    const inline =
      operation === "setPostLike" ||
      operation === "postEngagementRead" ||
      operation === "projectPlanningContext" ||
      operation === "projectProposalSave" ||
      operation.startsWith("proposal") && [
        "proposalDiscussion",
        "proposalComment",
        "proposalReply",
        "proposalPlanQuote",
        "proposalPlanStart",
        "proposalIssuePreview",
        "proposalIssueApprove",
        "proposalIssueRetry",
      ].includes(operation);
    if (!inline) {
      setBusy(true);
      setNoticeKind("info");
      setNotice("");
    }
    try {
      if (demo) {
        setNotice(
          "Synthetic demo action only. No provider, payment, execution or GitHub write occurred.",
        );
        return "demo";
      }
      if (operation === "preferences" && args.analytics === false)
        rejectAnalytics();
      const res = await fetch("/api/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operation, args }),
        signal:
          operation === "setPostLike" ? AbortSignal.timeout(8000)
            : operation === "postEngagementRead" ? AbortSignal.timeout(4000)
            : operation === "proposalComment" || operation === "proposalReply"
              ? AbortSignal.timeout(12000) : undefined,
      });
      const sessionLost = () => {
        clearAccess();
        throw new Error(
          "Your session or access changed. Sign in again to continue.",
        );
      };
      if (res.redirected || res.status === 401) sessionLost();
      if (!res.headers.get("content-type")?.includes("application/json"))
        throw new Error(
          "The application host is temporarily unavailable. No success was confirmed. Check the inbox before retrying this action.",
        );
      const body = await res.json();
      if (!res.ok) {
        if (body.code === "ACCESS_LOST") sessionLost();
        if (body.code === "REAUTH_REQUIRED") redirectForAuthentication();
        if (!demo)
          track("operation_failed", {
            operation,
            code: body.code ?? "UNKNOWN",
          });
        throw Object.assign(new Error(body.error), {
          code: body.code,
          outcome: "rejected",
        });
      }
      if (
        [
          "proposalDiscussion",
          "proposalComment",
          "proposalReply",
          "proposalPlanQuote",
          "proposalPlanStart",
          "proposalIssuePreview",
          "proposalIssueApprove",
          "proposalIssueRetry",
          "projectPlanningContext",
          "projectProposalSave",
          "workCloudTextPreview",
          "workCloudTextApprove",
          "checkPersonalSession",
          "subscriptionTrialList",
          "subscriptionTrialBundle",
          "setupJourney",
          "acquisitionStatus",
          "publicOwn",
          "savedPublicDetail",
          "sourceRelationships",
          "setPostLike",
          "postEngagementRead",
          "postTrends",
          "projectRecommendations",
          "setProjectPriority",
        ].includes(operation)
      )
        return body.result;
      const event = productAnalyticsEvent(operation, args, body.result);
      if (!demo && event && operation !== "editPlan")
        track(event.event, event.properties);
      if (operation === "captureWorkCloud" || operation === "saveLink") {
        void refreshData().catch(() => {});
        return body.result;
      }
      if (!demo && operation === "editPlan")
        journey.planRetained(
          `${args.id}:${args.version}:${JSON.stringify(args.plan)}`.slice(
            0,
            512,
          ),
        );
      await refreshData().catch(() =>
        setNotice("Saved. Refresh the page to see the update."),
      );
      if (operation === "deleteSource") go("library");
      setNotice(
        operation === "deleteSource"
          ? "Source deleted."
          : operation === "suggestCategory"
            ? "Category name submitted for review."
            : ((
                {
                  improvementStart: "Plan prepared. Review it in Improvements.",
                  subscriptionTrialPrepare:
                    "Trial evidence prepared for your agent.",
                  subscriptionTrialFinish:
                    "Trial results added. Review them in Library.",
                  subscriptionTrialCancel: "Trial evidence deleted.",
                  scanPrepare:
                    "Counting your full library. Review the scan before analysis starts.",
                  scanApprove:
                    "Library scan started within your maximum spend.",
                  scanPause:
                    "Scan updated. Already approved work retains its existing limits.",
                  improvementExecute:
                    "AI coding queued within your maximum spend.",
                  improvementOutcome: "Your feedback was recorded.",
                  improvementPolicySave: "Project limits saved.",
                  improvementPolicyPause: "Continuous operation paused.",
                  improvementCategorize: "Plan added to the routine queue.",
                  improvementPreferencesSave:
                    "Preferences saved. Future ideas will use them.",
                  improvementRefresh: "Progress refreshed.",
                  issuePublish: "Issue published to GitHub.",
                  issuePrepare: "GitHub access checked.",
                  issueRefresh: "GitHub issue refreshed.",
                  process: "Analysis queued.",
                  knowledgeEvaluate: "Idea evaluation queued.",
                  knowledgeCorrect: "Topic updated.",
                  draftProfile:
                    "Context draft prepared. Review it in Projects.",
                  confirmProfile: "Business context confirmed.",
                  publish: "Pull request publication completed.",
                  approve: "Coding queued within your maximum spend.",
                  cancel: "Stop requested.",
                } as Record<string, string>
              )[operation] ?? "Saved."),
      );
      setNoticeKind("success");
      return body.result;
    } catch (e) {
      if (!inline && !(e instanceof SignInRedirect)) {
        setNoticeKind("error");
        setNotice(e instanceof Error ? e.message : "The action failed.");
      }
      if (strict) throw e;
    } finally {
      if (!inline) setBusy(false);
    }
  }
  const strictCall = (operation: string, args: any) =>
    call(operation, args, true);
  const syncRoute = useEffectEvent(() => {
    setView(
      initialView === "account"
        ? "menu"
        : initialView === "plans"
          ? "proposals"
          : initialView,
    );
    setSelected(initialSource ?? null);
  });
  useEffect(() => {
    syncRoute();
  }, [initialView, organizationId]);
  const [projectScanOpen, setProjectScanOpen] = useState(false);
  const [projectEvidenceOpen, setProjectEvidenceOpen] =
    useState(!!initialReviewDraftId);
  const [projectEvidenceSection, setProjectEvidenceSection] = useState<
    "topics" | "ideas" | "issues"
  >(initialReviewDraftId ? "issues" : "topics");
  useEffect(() => {
    if (view !== "projects" || loadingView) return;
    const revealRepository = () => {
      const anchor = location.hash.slice(1);
      if (!anchor.startsWith("repository-")) return;
      const repository = document.getElementById(anchor);
      const settings =
        document.querySelector<HTMLDetailsElement>("#work-project-settings");
      if (!repository || !settings?.contains(repository)) return;
      settings.open = true;
      if (repository instanceof HTMLDetailsElement) repository.open = true;
      repository.scrollIntoView({ block: "start", behavior: "instant" });
    };
    revealRepository();
    window.addEventListener("hashchange", revealRepository);
    return () => window.removeEventListener("hashchange", revealRepository);
  }, [view, loadingView]);
  const pointerInput = useRef(false);
  useEffect(() => {
    const pointer = () => {
      pointerInput.current = true;
    };
    const keyboard = () => {
      pointerInput.current = false;
    };
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", keyboard, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", keyboard, true);
    };
  }, []);
  const interfaceMotion = useInterfaceMotion();
  function prepareNavigation(destination: string, postsQuery = libraryQuery) {
    if (demo || view === destination) return;
    viewGeneration.current++;
    libraryRequest.current++;
    libraryAbort.current?.abort();
    if (loadedView.current === view && !["source", "proposal", "shared"].includes(view)) {
      visitedViews.current.set(view, data);
    }
    const cached = visitedViews.current.get(destination);
    const usesPostList = destination === "posts" || destination === "library";
    if (cached && !["home", "menu"].includes(destination)) {
      loadedView.current = destination;
      const page = libraryPage.current;
      setData(usesPostList
        ? { ...cached, sources: page?.query === postsQuery ? page.sources : [],
            libraryNext: page?.query === postsQuery ? page.libraryNext : null }
        : cached);
    }
    if (usesPostList) {
      setLibraryLoading(libraryPage.current?.query !== postsQuery);
      setLibraryError("");
    }
    setViewError(false);
    setLoadingView(!cached && destination !== "home" && destination !== "menu");
  }
  const prepareHistoryNavigation = useEffectEvent(prepareNavigation);
  const go = (v: string) => {
    if (!demo && v === "billing") {
      router.push(`/app/${organizationId}/billing`);
      return;
    }
    if (v === "library") setLibraryShowsPosts(false);
    const nextFilter = v === "posts" ? filter || defaultPostsStatus : filter;
    const postQuery = {
      q: search,
      state: nextFilter,
      category,
      sort,
      uploaded,
    };
    prepareNavigation(v, new URLSearchParams(postQuery).toString());
    if (v === "posts") setFilter(nextFilter);
    if (view === "home" && v !== view) homeScroll.current = window.scrollY;
    setView(v);
    setSelected(null);
    if (!demo) {
      track("workspace_viewed", { view: v });
      const query = new URLSearchParams();
      if (v === "home" && homePreview.current) query.set("homeMode", "compact");
      if (v === "posts") {
        for (const [key, value] of Object.entries(postQuery)) {
          if (value && (key !== "sort" || value !== "newest"))
            query.set(key, value);
        }
      }
      history.pushState(
        history.state,
        "",
        `/app/${organizationId}${v === "home" ? "" : v === "menu" ? "/account" : `/${v}`}${query.size ? `?${query}` : ""}`,
      );
    }
    if (view !== v) window.scrollTo({ top: 0, behavior: "instant" });
  };
  useEffect(() => {
    if (demo) return;
    const recover = () => {
      const parts = location.pathname.split("/").filter(Boolean);
      if (parts[0] !== "app" || parts[1] !== organizationId) return;
      const target = parts[2] || "home";
      if (
        [
          "home",
          "library",
          "trends",
          "posts",
          "shared",
          "projects",
          "improvements",
          "inbox",
          "runs",
          "proposals",
          "usage",
          "connections",
          "runners",
          "privacy",
          "account",
        ].includes(target) &&
        !parts[3]
      ) {
        const query = new URLSearchParams(location.search);
        if (target === "posts" || target === "library") {
          setSearch(query.get("q") ?? "");
          setFilter(query.get("state") || (target === "posts" ? defaultPostsStatus : ""));
          setCategory(query.get("category") ?? "");
          setSort(query.get("sort") ?? "newest");
          setUploaded(uploadDateFilter(query.get("uploaded")));
          if (target === "library")
            setLibraryShowsPosts(
              ["q", "state", "category", "uploaded"].some((key) => Boolean(query.get(key))) ||
                (query.has("sort") && query.get("sort") !== "newest"),
            );
        }
        const destination = target === "account" ? "menu" : target;
        if (destination !== view) {
          prepareHistoryNavigation(destination, new URLSearchParams({
            q: query.get("q") ?? "",
            state: query.get("state") || (target === "posts" ? defaultPostsStatus : ""),
            category: query.get("category") ?? "",
            sort: query.get("sort") ?? "newest",
            uploaded: uploadDateFilter(query.get("uploaded")),
          }).toString());
          setView(destination);
        }
        setSelected(null);
      }
    };
    // The router may restore a cached list rendered before its URL filters changed.
    const restore = requestAnimationFrame(recover);
    window.addEventListener("popstate", recover);
    return () => {
      cancelAnimationFrame(restore);
      window.removeEventListener("popstate", recover);
    };
  }, [demo, organizationId, view]);
  const minimumUploadDate = publishedAfterFor(uploaded);
  useEffect(() => {
    if (view === "source" && !demo && viewerId && selected?.state === "ready")
      rememberSeenPost(viewerId, organizationId, {
        id: id(selected),
        generation: selected.generation ?? 0,
      });
  }, [demo, organizationId, selected, view, viewerId]);
  const filtered = !demo
    ? data.sources
    : data.sources.filter(
        (s) =>
          (!search ||
            [
              s.title,
              s.summary,
              s.text,
              ...(s.tags ?? []),
              ...(s.mainPoints ?? []),
            ]
              .join(" ")
              .toLowerCase()
              .includes(search.toLowerCase())) &&
          (!category || s.categoryKeys?.includes(category)) &&
          (minimumUploadDate === undefined || (s.publishedAt ?? 0) >= minimumUploadDate) &&
          (!filter ||
            filter === "all" ||
            (filter === "not_analyzed" && s.state !== "ready") ||
            (filter === "in_progress" && ["queued", "processing"].includes(s.state)) ||
            s.state === filter ||
            s.matches?.some((m: any) => m.disposition === filter)),
      );
  const restoreMorePosts = useEffectEvent(() => void loadLibrary(true));
  useEffect(() => {
    if (demo || !showingPosts || libraryLoading || libraryError) return;
    const position = getPostsReturnPosition();
    const href = location.pathname + location.search;
    if (position?.href !== href) return;

    const frame = requestAnimationFrame(() => {
      if (location.pathname + location.search !== href) return;
      const target = document.querySelector<HTMLElement>(
        `[data-post-id="${CSS.escape(position.postId)}"] .source-hitarea`,
      );
      if (!target) {
        if (data.libraryNext && data.sources.length < position.shown)
          restoreMorePosts();
        return;
      }
      window.scrollTo({ top: position.top, behavior: "instant" });
      target.focus({ preventScroll: true });
      try {
        sessionStorage.removeItem(postsReturnKey);
      } catch {
        // Keep the result visible when storage is blocked.
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [
    demo,
    showingPosts,
    libraryLoading,
    libraryError,
    data.libraryNext,
    data.sources.length,
  ]);

  function postHref(s: any) {
    if (s.searchHref) {
      const link = new URL(s.searchHref);
      return link.pathname + link.search;
    }
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ q: search, state: filter, category, sort, uploaded }))
      if (value && (key !== "sort" || value !== "newest")) query.set(key, value);
    return `/app/${organizationId}/posts/${encodeURIComponent(id(s))}${query.size ? `?${query}` : ""}`;
  }
  function findSource(s: any) {
    if (!demo) {
      if (showingPosts) {
        try {
          const position: PostsReturnPosition = {
            href: location.pathname + location.search,
            top: window.scrollY,
            postId: id(s),
            shown: data.sources.length,
            recordedAt: Date.now(),
          };
          sessionStorage.setItem(postsReturnKey, JSON.stringify(position));
        } catch {
          // Opening a post does not depend on browser storage.
        }
      }
      track("source_viewed", {
        kind: s.kind,
        state: s.state,
        coverage: s.coverage,
      });
    }
    if (s.searchHref && !demo) {
      router.push(postHref(s));
      return;
    }
    setSelected(s);
    setView("source");
    if (!demo) router.push(postHref(s));
  }
  const accountView = ["menu", "usage", "runners", "connections", "privacy", "billing"].includes(view);
  const openAccountView = (destination: string) => {
    go(destination);
    if (destination === "billing" && !demo) return;
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>("main [data-account-heading]")?.focus({ preventScroll: true });
    });
  };
  const nav = [
    ["home", "Home", Home],
    ["posts", "Posts", Library],
    ["trends", "Save activity", Gauge],
    ["save", "Save", Plus],
    ["library", "Knowledge", Video],
    ["projects", "Work", GitBranch],
    ["improvements", "Outcomes", FileCheck2],
    ["inbox", "Activity", Inbox],
    ["runs", "Runs & PRs", GitPullRequest],
    ["proposals", "Proposals", FileEdit],
    ["usage", "Usage", Gauge],
    ["connections", "Connections", Plug],
    ["runners", "Computers", Laptop],
    ["privacy", "Privacy", ShieldCheck],
    ["billing", "Billing", CreditCard],
  ] as const;
  return (
    <div
      className={`product-shell atlas-shell quiet-shell redesigned-shell ${view === "trends" ? "trends-view" : ""} ${view === "home" ? `feed-view ${demo ? "feed-demo" : ""}` : ""}`}
    >
      <AppTheme />
      <aside className="product-rail">
        <Link
          className="desktop-rail-brand"
          href={demo ? "/demo" : `/app/${organizationId}`}
          prefetch={false}
          aria-label="VibeScroll Home"
          onClick={(event) => {
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            event.preventDefault();
            go("home");
          }}
        >
          <Image src="/icon.svg" alt="" width={30} height={30} />
        </Link>
        <nav aria-label="Application">
          {nav
            .filter(([key]) =>
              ["home", "posts", "save", "projects"].includes(key),
            )
            .map(([key, title]) => (
              <button
                type="button"
                key={key}
                aria-current={
                  mobileNavigationGroup(view) ===
                  (key === "posts" ? "library" : key)
                    ? "page"
                    : undefined
                }
                className={
                  key === "save"
                    ? "rail-save"
                    : mobileNavigationGroup(view) ===
                        (key === "posts" ? "library" : key)
                      ? "active"
                      : ""
                }
                disabled={
                  key === "save" &&
                  ((readOnly && !demo) || !accessAvailable)
                }
                onClick={() => (key === "save" ? void openCapture() : go(key))}
              >
                <NavigationIcon name={key} />
                {key === "posts" ? "Library" : title}
              </button>
            ))}
        </nav>
        <div className="rail-bottom">
          <AccountMenu
            organizationId={organizationId}
            workspace={data.workspaceName}
            go={go}
            demo={demo}
            profile={profile}
            active={mobileNavigationGroup(view) === "account"}
          />
        </div>
      </aside>
      <div className="product-body">
        {readOnly && !demo && (
          <p className="workspace-access-notice">
            Viewer access. You can read this workspace. Captures, edits,
            approvals, execution and billing changes require another role.
          </p>
        )}
        <main id="main" className="product-main" data-app-view={view}>
          {view === "home" ? (
            <h1 className="sr-only">Home</h1>
          ) : (
            <div
              className={`page-heading ${view === "source" || view === "proposal" ? "detail-heading" : ""} ${view === "source" ? "source-heading" : ""}`}
            >
              <div>
                {!demo && accountView && view !== "menu" && (
                  <AccountBack href={`/app/${organizationId}/account`} label="Account" />
                )}
                <h1
                  data-account-heading={accountView ? "" : undefined}
                  tabIndex={accountView ? -1 : undefined}
                  className={
                    view === "source" || view === "proposal" ? "sr-only" : undefined
                  }
                >
                  {view === "source"
                    ? selected
                      ? postDisplayTitle(selected)
                      : "Source unavailable"
                    : view === "proposal"
                      ? selected?.title
                      : view === "menu"
                        ? "Account"
                        : view === "projects"
                          ? "Projects"
                          : view === "runs"
                            ? "Tasks"
                            : view === "shared"
                              ? "Shared posts"
                              : (nav.find((n) => n[0] === view)?.[1] ??
                                "Review plan")}
                </h1>
              </div>
              {selected && view === "proposal" && (
                <button
                  type="button"
                  className="workspace-subpage-back product-detail-return"
                  onClick={() => go("proposals")}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Proposals
                </button>
              )}
            </div>
          )}
          {isWorkView(view) && (
            <WorkNavigation
              organizationId={organizationId}
              active={view}
              unread={hasUnreadWorkActivity(data.notifications)}
              onNavigate={go}
            />
          )}
          <NoticeToast
            message={captureOpen ? "" : notice}
            kind={noticeKind}
            onDismiss={() => setNotice("")}
          />
          {["posts", "library", "trends", "shared"].includes(view) && (
            <nav className="posts-sections" aria-label="Saved posts">
              {[
                ["posts", "Posts"],
                ["library", "Knowledge"],
                ...(view === "trends" ? [["trends", "Save activity"]] : []),
                ...(!data.privateLibrary && !demo || view === "shared"
                  ? [["shared", "Shared posts"]]
                  : []),
              ].map(([destination, title]) => (
                <button
                  key={destination}
                  type="button"
                  aria-current={view === destination ? "page" : undefined}
                  onClick={() => go(destination)}
                >
                  {title}
                </button>
              ))}
              {!demo && data.privateLibrary && (
                <Link href={`/app/${organizationId}/catalog`} className="posts-catalog-link" prefetch={false}>Catalog</Link>
              )}
            </nav>
          )}
          {accessAvailable && visitedHome && !loadingView && view === "home" && !demo && publicEdition && publicVersion && (
            <PublicSaveContinuation
              slug={publicEdition}
              version={publicVersion}
              organizationId={organizationId}
              call={strictCall}
              disabled={readOnly}
            />
          )}
          {accessAvailable && visitedHome && (
            <div hidden={view !== "home"}>
              <HomeFeed
                key={organizationId}
                organizationId={organizationId}
                viewerId={viewerId}
                initialPage={home.recentPosts}
                visible={view === "home"}
                demo={demo}
                readOnly={readOnly}
                localPreview={localSnapshot}
                call={strictCall}
                onSave={() => void openCapture()}
                onPosts={() => go("posts")}
              />
            </div>
          )}
          {!accessAvailable ? (
            <section className="panel" role="alert">
              <h2>Your access changed</h2>
              <p>
                Sign in again to reload current permitted data. Your unsaved
                link remains on this page.
              </p>
              <Link
                prefetch={false}
                href={`/sign-in?reauth=true&returnTo=${encodeURIComponent(`/app/${organizationId}/`)}`}
              >
                Sign in again
              </Link>
            </section>
          ) : viewError && view !== "home" && loadedView.current !== view ? (
            <ErrorState
              title="This page could not load"
              detail="Try loading this page again."
              onRetry={() => {
                setViewError(false);
                setLoadingView(true);
                void refreshData()
                  .catch(() => setViewError(true))
                  .finally(() => setLoadingView(false));
              }}
            />
          ) : loadingView ||
            (data.compact && view !== "home" && view !== "menu") ? (
            isWorkView(view) ? <WorkLoading view={view} /> : view === "posts" ? <PostsListPlaceholder /> : (
              <section aria-busy="true" className="studio-empty">
                <LibrarySkeleton kind="page" rows={3} />
              </section>
            )
          ) : (
            <>
              {viewError && view !== "home" && (
                <output className="fine">
                  Could not refresh this page.{" "}
                  <button type="button" onClick={() => {
                    void refreshData().then(() => setViewError(false)).catch(() => {});
                  }}>Retry</button>
                </output>
              )}
              {view === "shared" && (
                <SharedKnowledge
                  key={`${organizationId}:${JSON.stringify([data.sharedKnowledge, data.selectedSharedKnowledge, data.sharedKnowledgeError])}`}
                  organizationId={organizationId}
                  workspaceName={data.workspaceName}
                  initial={data.sharedKnowledge}
                  initialDetail={data.selectedSharedKnowledge}
                  initialError={data.sharedKnowledgeError}
                  privateWorkspace={data.privateLibrary}
                  catalogHref={demo ? undefined : `/app/${organizationId}/catalog`}
                />
              )}
              {view === "improvements" && localSnapshot && (
                <RecordedWorkOutcomes
                  runs={data.runs}
                  repositories={data.repositories}
                  proposals={data.proposals}
                />
              )}
              {view === "improvements" && !localSnapshot && (
                <Improvements
                  key={organizationId}
                  organizationId={organizationId}
                  call={call}
                  readOnly={readOnly}
                  demo={demo}
                  executionReady={
                    data.customerRoutes?.execution?.cloudReady === true
                  }
                  availableCredits={
                    data.usage?.wallet
                      ? Math.max(
                          0,
                          data.usage.wallet.granted -
                            data.usage.wallet.spent -
                            data.usage.wallet.reserved,
                        )
                      : 0
                  }
                  onOpenIssues={() => {
                    setProjectEvidenceSection("issues");
                    setProjectEvidenceOpen(true);
                    go("projects");
                  }}
                  onOpenRuns={() => go("runs")}
                  computeReservationCredits={
                    data.customerRoutes?.execution?.computeReservationCredits
                  }
                  creditsPerSecond={
                    data.customerRoutes?.execution?.creditsPerSecond
                  }
                />
              )}
              {view === "trends" && (
                <>
                  <RecentSaveActivity
                    organizationId={organizationId}
                    recent={data.recentPosts}
                    onSave={() => void openCapture()}
                    onImport={readOnly ? undefined : () => void openCapture("import", false)}
                  />
                  {!localSnapshot && (
                    <TrendsDashboard
                      organizationId={organizationId}
                      call={strictCall}
                      demo={demo}
                    />
                  )}
                </>
              )}
              {view === "library" && !showingPosts && (
                <div className="library-knowledge-container">
                  <KnowledgeLibrary
                    enabled
                    section="topics"
                    key={organizationId}
                    organizationId={organizationId}
                    repositories={data.repositories}
                    readOnly={readOnly || localSnapshot}
                    demo={demo}
                    call={localSnapshot ? undefined : call}
                    onOpenImprovements={() => go("improvements")}
                  />
                </div>
              )}
              {view === "home" && (
                <>
                  {data.privateLibrary && !demo && (
                    <details
                      id="library-purpose"
                      className="quiet-overview"
                      onToggle={(event) =>
                        setLibraryPreferencesOpen(event.currentTarget.open)
                      }
                    >
                      <summary>Library preferences</summary>
                      {libraryPreferencesOpen && (
                        <PrivateLibrary
                          key={organizationId}
                          organizationId={organizationId}
                          call={call}
                          readOnly={readOnly}
                          onOpenSource={findSource}
                          onSave={() => void openCapture()}
                          onProjects={() => go("projects")}
                        />
                      )}
                    </details>
                  )}
                </>
              )}
              {showingPosts && (
                <>
                  <search
                    className="posts-toolbar"
                    aria-label="Search and filter posts"
                  >
                    <div className="posts-search-field">
                      <Search size={18} aria-hidden="true" />
                      <input
                        aria-label="Search posts"
                        type="search"
                        value={search}
                        placeholder="Search posts"
                        onChange={(e) => {
                          setSearch(e.target.value);
                          updatePostsQuery("q", e.target.value);
                        }}
                      />
                      {search && (
                        <button
                          type="button"
                          aria-label="Clear search"
                          className="asset-icon-button"
                          onClick={() => {
                            setSearch("");
                            updatePostsQuery("q", "");
                          }}
                        >
                          <X size={18} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <PostCategoryPicker
                      categories={data.categories ?? []}
                      value={category}
                      onChange={(value) => {
                        setCategory(value);
                        updatePostsQuery("category", value);
                      }}
                    />
                    <ChoiceSelect
                      aria-label="Analysis status"
                      value={filter || "all"}
                      onValueChange={(value) => {
                        setFilter(value);
                        updatePostsQuery("state", value);
                      }}
                    >
                      <option value="ready">Fully analyzed</option>
                      <option value="all">All posts</option>
                      <option value="not_analyzed">Without analysis</option>
                      <option value="in_progress">In progress</option>
                      <option value="failed">Needs attention</option>
                    </ChoiceSelect>
                    <ChoiceSelect
                      aria-label="Original upload date"
                      value={uploaded || "any"}
                      onValueChange={(value) => {
                        const next = uploadDateFilter(value);
                        setUploaded(next);
                        updatePostsQuery("uploaded", next);
                      }}
                    >
                      <option value="any">Any upload date</option>
                      <option value="7">Past 7 days</option>
                      <option value="30">Past 30 days</option>
                      <option value="365">Past year</option>
                    </ChoiceSelect>
                    {!search.trim() && (
                      <ChoiceSelect
                        aria-label="Sort posts"
                        value={["oldest", "published"].includes(sort) ? sort : "newest"}
                        onValueChange={(value) => {
                          setSort(value);
                          updatePostsQuery("sort", value === "newest" ? "" : value);
                        }}
                      >
                        <option value="newest">Recently added</option>
                        <option value="oldest">Oldest added</option>
                        <option value="published">Recently uploaded</option>
                      </ChoiceSelect>
                    )}
                  </search>
                  {libraryError && !pagingError && (
                    <div className="post-list-error" role="alert">
                      <p>{libraryError}</p>
                      <Button busy={libraryLoading} onClick={() => void loadLibrary()}>Try again</Button>
                    </div>
                  )}
                  <div className="posts-list-summary">
                    <output className="sr-only">
                      {!libraryError && libraryLoading && filtered.length ? "Updating results…" : ""}
                    </output>
                    {(search || uploaded || (filter && filter !== (view === "posts" ? defaultPostsStatus : "")) || category || sort !== "newest") && (
                      <button type="button" className="posts-clear-filters" onClick={clearPostsFilters}>Clear filters</button>
                    )}
                  </div>
                  <div className="source-list" aria-busy={libraryLoading || awaitingFirstLibraryPage}>
                    {awaitingFirstLibraryPage && !filtered.length ? (
                      <LibrarySkeleton kind="posts" rows={5} />
                    ) : filtered.length ? (
                      filtered.map((post) => {
                        const creator = post.linkPreview?.authorName ?? post.authorName;
                        const creatorKey = post.creator?.generation === post.generation ? post.creator?.key : undefined;
                        const title = postDisplayTitle(post);
                        const topic = post.categoryNames?.[0] ?? (post.categoryKeys?.[0] ? postTopicName(post.categoryKeys[0]) : post.tags?.[0]);
                        const summary = post.searchMatch?.excerpt || post.summary;
                        const repeatsTitle = summary?.startsWith(title.replace(/…$/, ""));
                        const preparation = ["queued", "processing"].includes(post.state);
                        const pending = preparation ? "Analysis in progress" :
                          post.state === "failed" ? "Analysis needs attention" :
                          post.state === "needs_upload" ? "Source unavailable" :
                          ["saved", "uploaded"].includes(post.state) ? "Saved for later" : null;
                        const hasThumbnail = post.state !== "needs_upload" && postThumbnailCandidates(post).length > 0;
                        return (
                          <article key={id(post)} className="library-post-row" data-post-id={id(post)} data-has-thumbnail={hasThumbnail}>
                            {hasThumbnail && (
                              <div className="library-post-media">
                                <SourceThumbnail source={post} demo={demo} />
                              </div>
                            )}
                            <div className="library-post-copy">
                              {creator && (
                                <div className="library-post-creator">
                                  {creatorKey && !demo
                                    ? <Link href={`/app/${organizationId}/creators/${encodeURIComponent(creatorKey)}`} prefetch={false}>{creator}</Link>
                                    : <button
                                        type="button"
                                        aria-label={`Search saved posts for ${creator}`}
                                        onClick={() => {
                                          setSearch(creator);
                                          if (!demo) updatePostsQuery("q", creator);
                                          window.scrollTo({ top: 0, behavior: "instant" });
                                        }}
                                      >{creator}</button>}
                                </div>
                              )}
                              <h2>{demo ? (
                                <button type="button" className="source-hitarea" onClick={() => findSource(post)}>{title}</button>
                              ) : (
                                <Link
                                  href={postHref(post)}
                                  prefetch={false}
                                  className="source-hitarea"
                                  onClick={(event) => {
                                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                    event.preventDefault();
                                    findSource(post);
                                  }}
                                >{title}</Link>
                              )}</h2>
                              {summary && (search || !repeatsTitle) && <p className="library-post-summary">{matchedExcerpt(summary, search)}</p>}
                              <div className="library-post-meta">
                                {topic && <span className="library-post-topic">{topic}</span>}
                                {post.createdAt && (
                                  <time dateTime={new Date(post.createdAt).toISOString()}>
                                    Added {calendarDate.format(post.createdAt)}
                                  </time>
                                )}
                                {pending && !demo && <span className="library-post-state" data-state={post.state}>{pending}</span>}
                              </div>
                            </div>
                            {post.insightCount > 0 && (
                              <span className="library-post-insights">
                                {post.insightCount} {post.insightCount === 1 ? "insight" : "insights"}
                              </span>
                            )}
                          </article>
                        );
                      })
                    ) : !libraryError && (
                      <div className="empty">
                        <h2>
                          {search || filter || category
                            ? data.libraryNext ? "No matches in results so far" : "No matching posts"
                            : "Your library is empty"}
                        </h2>
                        <p>
                          {search || filter || category
                            ? "Try a shorter query or change the category."
                            : "Save a post link to find it here later."}
                        </p>
                        {!(search || filter || category) && (
                          <Button busy={busy} primary onClick={() => void openCapture()}>Save a post</Button>
                        )}
                      </div>
                    )}
                  </div>
                  {!demo && data.libraryNext && (
                    <div ref={postsEnd} className="posts-list-tail">
                      {pagingError ? (
                        <div className="post-list-error" role="alert">
                          <p>More posts could not load.</p>
                          <Button busy={libraryLoading} onClick={() => void loadLibrary(true)}>Retry loading more posts</Button>
                        </div>
                      ) : libraryLoading && filtered.length ? (
                        <output>Loading more posts…</output>
                      ) : (
                        <button className="posts-keyboard-more" type="button" onClick={() => void loadLibrary(true)}>Load next page</button>
                      )}
                    </div>
                  )}
                </>
              )}
              {view === "source" && selected && (
                <SourceDetail
                  key={id(selected)}
                  source={selected}
                  authoritative={
                    data.workspaceSlice === "source" &&
                    data.selectedSource === selected
                  }
                  readOnly={readOnly}
                  busy={busy}
                  canSuggestCategories={canSuggestCategories}
                  canRepairEvidence={canRepairEvidence}
                  demo={demo}
                  localPreview={localSnapshot}
                  org={organizationId}
                  repos={data.repositories}
                  projectSuggestions={data.projectSuggestions}
                  devices={data.devices ?? []}
                  personalEnabled={
                    !demo && data.aiPreference?.personalAlphaEnabled === true
                  }
                  linkAnalysisEnabled={data.aiPreference?.linkAnalysisEnabled}
                  cloudEnabled={data.aiPreference?.cloudAnalysisEnabled}
                  preparedEnabled={data.aiPreference?.preparedAnalysisEnabled}
                  call={call}
                  strictCall={strictCall}
                  onRefresh={() => {
                    void refreshWorkspace().catch(() => setViewError(true));
                  }}
                  journey={journey}
                  onProposal={(p: any) => {
                    setSelected(p);
                    setView("proposal");
                  }}
                />
              )}
              {view === "source" && !selected && (
                <div className="panel empty-state">
                  <p>This source is no longer available in this workspace.</p>
                  <Button onClick={() => go("library")}>Open library</Button>
                </div>
              )}
              {view === "projects" && (
                <>
                  <WorkProjects
                    organizationId={organizationId}
                    repositories={data.repositories}
                    projects={data.projects}
                    proposals={data.proposals}
                    canCreate={!readOnly && !demo && ["owner", "admin"].includes(data.role ?? "")}
                    onOpenProposal={demo ? (proposalId) => void openProposal(proposalId) : undefined}
                    onManage={() => {
                      const settings = document.querySelector<HTMLDetailsElement>("#work-project-settings");
                      if (!settings) return;
                      settings.open = true;
                      settings.querySelector("summary")?.focus();
                    }}
                  />
                  <details
                    id="work-project-settings"
                    className="panel atlas-project-settings work-project-settings"
                  >
                    <summary>Manage repositories</summary>
                    <RepositoryChecklist
                      key={`selection:${organizationId}`}
                      organizationId={organizationId}
                      repositories={data.repositories}
                      choices={data.githubChoices ?? []}
                      call={call}
                      readOnly={readOnly || localSnapshot}
                      demo={demo}
                    />
                    {data.repositories.length > 0 && (
                      <section id="work-project-context" className="work-context-list" aria-label="Saved project context">
                        <h2>Project context</h2>
                        {data.repositories.map((r) => (
                          <BusinessContext
                            key={`${id(r)}:${r.profileVersion}:${r.selectionVersion ?? 0}:${r.profileDraftSha ?? ""}`}
                            repo={r}
                            call={call}
                            readOnly={readOnly || demo || localSnapshot}
                          />
                        ))}
                      </section>
                    )}
                  </details>
                  <details
                    className="panel"
                    open={projectEvidenceOpen}
                    onToggle={(event) =>
                      setProjectEvidenceOpen(event.currentTarget.open)
                    }
                  >
                    <summary>Project evidence</summary>
                    <LibrarySections
                      active={projectEvidenceSection}
                      onSelect={(section) => {
                        if (section !== "posts")
                          setProjectEvidenceSection(section);
                      }}
                    />
                    <KnowledgeLibrary
                      enabled={projectEvidenceOpen}
                      section={projectEvidenceSection}
                      targetDraftId={initialReviewDraftId}
                      key={`project-knowledge:${organizationId}`}
                      organizationId={organizationId}
                      repositories={data.repositories}
                      readOnly={readOnly}
                      demo={demo}
                      call={call}
                      onOpenImprovements={() => go("improvements")}
                    />
                  </details>
                </>
              )}
              {view === "proposals" && (
                <>
                  <WorkProposals
                    organizationId={organizationId}
                    proposals={data.proposals}
                    repositories={data.repositories}
                    onOpenProposal={demo ? (proposalId) => void openProposal(proposalId) : undefined}
                    onOpenPosts={() => go("posts")}
                  />
                  <details className="panel" onToggle={(event) => setProjectScanOpen(event.currentTarget.open)}>
                    <summary>Find proposals in saved insights</summary>
                    <LibraryScan
                      enabled={projectScanOpen}
                      key={`scan:${organizationId}`}
                      organizationId={organizationId}
                      repositories={data.repositories}
                      devices={data.devices ?? []}
                      call={call}
                      readOnly={readOnly}
                      demo={demo}
                      onOpenIssues={() => {
                        setProjectEvidenceSection("issues");
                        setProjectEvidenceOpen(true);
                        go("projects");
                      }}
                    />
                  </details>
                </>
              )}
              {view === "proposal" && selected && (
                <StandaloneProposal
                  proposal={
                    selected.repo
                      ? selected
                      : {
                          ...selected,
                          repo: {
                            fullName:
                              data.repositories.find(
                                (repo) => id(repo) === selected.repositoryId,
                              )?.fullName ?? "Project",
                          },
                        }
                  }
                  organizationId={organizationId}
                  showReferences={!demo}
                  fit={
                    data.projectSuggestions?.items.find(
                      (project) => project.id === selected.repositoryId,
                    )?.fit
                  }
                  call={strictCall}
                  readOnly={readOnly}
                  discussionEnabled={
                    selected.detail?.schemaVersion === "chat-project-proposal-v1" &&
                    !demo &&
                    !localSnapshot
                  }
                >
                  {selected.detail?.schemaVersion !== "chat-project-proposal-v1" && (
                    <div className="work-proposal-support">
                      <section className="work-detail-card work-review-summary">
                        <h3>Assessment</h3>
                        <WorkStatus value={selected.disposition} />
                        {selected.reviewerCorrection && (
                          <p>
                            Changed from {label(selected.reviewerCorrection.from)} to{" "}
                            {label(selected.reviewerCorrection.to)}.{" "}
                            {selected.reviewerCorrection.reason}
                          </p>
                        )}
                        {selected.detail?.benefitHypothesis && (
                          <div>
                            <h4>Expected benefit</h4>
                            <p>{selected.detail.benefitHypothesis}</p>
                          </div>
                        )}
                        {!!selected.detail?.risks?.length && (
                          <div>
                            <h4>Risks</h4>
                            <ul>
                              {selected.detail.risks.map((risk: string) => (
                                <li key={risk}>{risk}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {!localSnapshot && (!readOnly || demo) && (
                          <div className="work-review-actions">
                            {([
                              ["accepted", "Accept proposal"],
                              ["rejected", "Reject"],
                              ["deferred", "Defer"],
                            ] as const).map(([decision, action]) => (
                              <Button
                                busy={busy}
                                key={decision}
                                primary={decision === "accepted"}
                                disabled={
                                  decision === "accepted" &&
                                  selected.disposition !== "relevant"
                                }
                                onClick={async () => {
                                  await call("decide", {
                                    id: id(selected),
                                    version: selected.version,
                                    decision,
                                    note: "",
                                  });
                                  if (demo)
                                    setSelected({ ...selected, review: decision });
                                }}
                              >
                                {action}
                              </Button>
                            ))}
                          </div>
                        )}
                      </section>
                      <ProposalTrail
                        proposal={selected}
                        runs={data.runs.filter(
                          (run) => run.proposalId === id(selected),
                        )}
                      />
                      {(selected.detail?.sourceEvidence ||
                        selected.detail?.repositoryEvidence) && (
                        <details className="work-detail-card work-review-detail">
                          <summary>Source and repository evidence</summary>
                          <pre>
                            {JSON.stringify(
                              {
                                source: selected.detail.sourceEvidence,
                                repository: selected.detail.repositoryEvidence,
                              },
                              null,
                              2,
                            )}
                          </pre>
                        </details>
                      )}
                      {!demo && !readOnly && !localSnapshot && (
                        <details className="work-detail-card work-review-detail">
                          <summary>Correct the assessment</summary>
                          <form
                            className="form-grid"
                            onSubmit={async (event) => {
                              event.preventDefault();
                              const form = new FormData(event.currentTarget);
                              await call("decide", {
                                id: id(selected),
                                version: selected.version,
                                decision: "accepted",
                                disposition: form.get("disposition"),
                                note: form.get("reason"),
                              });
                            }}
                          >
                            <label>
                              Reviewer assessment
                              <ChoiceSelect
                                name="disposition"
                                defaultValue={selected.disposition}
                              >
                                {[
                                  "relevant",
                                  "no_fit",
                                  "already_implemented",
                                  "unsupported_claim",
                                  "needs_context",
                                  "defer",
                                ].map((value) => (
                                  <option key={value} value={value}>
                                    {label(value)}
                                  </option>
                                ))}
                              </ChoiceSelect>
                            </label>
                            <label>
                              Evidence and reason for any correction
                              <textarea
                                name="reason"
                                maxLength={2000}
                                placeholder="Explain the source and repository evidence. Changing an assessment requires a reason."
                              />
                            </label>
                            <button
                              className="button primary"
                              disabled={busy}
                              type="submit"
                            >
                              {busy
                                ? "Saving assessment…"
                                : "Accept reviewed relevant proposal"}
                            </button>
                          </form>
                        </details>
                      )}
                      {!localSnapshot && (!readOnly || demo) && (
                        <>
                          <details className="work-detail-card work-review-detail">
                            <summary>Plan editor and export</summary>
                            <div className="form-grid">
                              <a
                                href="/help/evaluate-an-idea-for-a-project"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Project decision and plan help
                              </a>
                              <Button
                                busy={busy}
                                disabled={selected.review !== "accepted"}
                                onClick={() =>
                                  call("draftPlan", {
                                    id: id(selected),
                                    version: selected.version,
                                    maxCredits: 10,
                                  })
                                }
                              >
                                Draft editable plan · up to 10 credits
                              </Button>
                              {selected.planDraft &&
                                selected.planDraftVersion === selected.version && (
                                  <details>
                                    <summary>Unconfirmed plan draft</summary>
                                    <pre>
                                      {JSON.stringify(selected.planDraft, null, 2)}
                                    </pre>
                                    <Button
                                      busy={busy}
                                      onClick={() =>
                                        setPlanText(
                                          JSON.stringify(selected.planDraft, null, 2),
                                        )
                                      }
                                    >
                                      Copy draft into editor
                                    </Button>
                                  </details>
                                )}
                              <p>
                                Save a new plan version before requesting execution.
                                Existing files must appear in the repository snapshot.
                              </p>
                              <PlanEditor
                                value={planText}
                                onChange={setPlanText}
                                disabled={busy || readOnly}
                              />
                              <div className="work-review-actions">
                                <Button
                                  primary
                                  busy={busy}
                                  disabled={selected.review !== "accepted"}
                                  onClick={async () => {
                                    try {
                                      await call("editPlan", {
                                        id: id(selected),
                                        version: selected.version,
                                        plan: reviewedPlan(planText),
                                      });
                                    } catch {
                                      setNotice(
                                        "Add a scope, at least one file, implementation step and check. Keep all required sections and valid JSON.",
                                      );
                                    }
                                  }}
                                >
                                  Save new plan version
                                </Button>
                                <Button
                                  busy={busy}
                                  onClick={() => {
                                    downloadText(
                                      "vibescroll-plan.json",
                                      planText,
                                      "application/json",
                                    );
                                    if (!demo)
                                      journey.planExported(
                                        `${id(selected)}:${selected.version}:${selected.updatedAt}`,
                                        "json",
                                      );
                                  }}
                                >
                                  Export plan
                                </Button>
                              </div>
                            </div>
                          </details>
                          <details className="work-detail-card work-review-detail">
                            <summary>Execution approval</summary>
                            <ExecutionApproval
                              proposal={selected}
                              call={call}
                              routes={data.customerRoutes}
                              usage={data.usage}
                              busy={busy}
                            />
                          </details>
                        </>
                      )}
                    </div>
                  )}
                </StandaloneProposal>
              )}
              {view === "runs" && (
                <WorkTasks
                  runs={data.runs}
                  onOpenProposals={() => go("proposals")}
                  render={(run) => {
                    const proposal = data.proposals.find((p) => id(p) === run.proposalId);
                    const repository = data.repositories.find((p) => id(p) === run.repositoryId);
                    return (
                      <RunCard
                        key={id(run)}
                        run={run}
                        title={proposal?.title}
                        repository={repository?.fullName}
                        handoff={proposal?.detail?.handoff}
                        call={call}
                        busy={busy}
                        readOnly={readOnly || localSnapshot}
                      />
                    );
                  }}
                />
              )}
              {view === "inbox" && (
                <WorkActivity
                  organizationId={organizationId}
                  notifications={data.notifications}
                  proposals={data.proposals}
                  connections={data.connections}
                  onOpenProposal={demo ? (proposalId) => void openProposal(proposalId) : undefined}
                  onConnections={() => go("connections")}
                  onProposals={() => go("proposals")}

                />
              )}
              {view === "usage" && (
                <UsageSummary
                  usage={
                    data.workspaceSlice === "usage"
                      ? data.usage
                      : usageOverview(data.usage)
                  }
                  organizationId={organizationId}
                  retry={localSnapshot ? undefined : refreshData}
                />
              )}
              {view === "connections" && (
                <AccountConnections
                  organizationId={organizationId}
                  canLoad={!localSnapshot}
                  canViewLaunchChecks={
                    !demo && (data.role === "owner" || data.role === "admin")
                  }
                  githubConnected={Boolean(
                    data.connections?.some(
                      (connection) =>
                        connection.provider === "github" &&
                        connection.status === "connected",
                    ),
                  )}
                  providerStatus={data.customerRoutes?.status}
                  reviewedModels={data.customerRoutes?.models.length ?? 0}
                  readOnly={readOnly}
                  role={data.role}
                  demo={demo}
                  busy={busy}
                  call={call}
                  openProjects={() => go("projects")}
                  openComputers={() => go("runners")}
                />
              )}
              {view === "runners" && (
                <AccountComputers
                  key={organizationId}
                  organizationId={organizationId}
                  devices={data.devices ?? []}
                  canPair={
                    !demo &&
                    !localSnapshot &&
                    !readOnly &&
                    (data.role === "owner" || data.role === "admin")
                  }
                  canRevoke={
                    !demo && !localSnapshot && !readOnly && data.role === "owner"
                  }
                  busy={busy}
                  call={call}
                />
              )}
              {view === "privacy" && (
                <AccountPrivacy
                  org={organizationId}
                  role={data.role}
                  preview={localSnapshot}
                  demo={demo}
                  disabled={readOnly || busy}
                  call={(operation, args) => call(operation, args, true)}
                />
              )}
              {view === "billing" && (
                <div className="account-content">
                  <section className="account-section account-billing-offer">
                    <ProOfferSummary />
                    <Link className="button secondary" href="/pricing" prefetch={false}>
                      Compare renewal options
                    </Link>
                  </section>
                </div>
              )}
              {view === "menu" && (
                <AccountOverview
                  viewerId={viewerId}
                  avatar={
                    <ProfileAvatar
                      profile={
                        profile ?? (demo ? { firstName: "Demo" } : undefined)
                      }
                    />
                  }
                  name={
                    profile?.name ||
                    profile?.firstName ||
                    (demo ? "Demo account" : "Your profile")
                  }
                  workspace={data.workspaceName ?? (demo ? "Demo workspace" : "Current workspace")}
                  organizationId={organizationId}
                  role={data.role}
                  privateLibrary={data.privateLibrary}
                  demo={demo}
                  go={openAccountView}
                  notificationSettings={
                    <details className="account-inline-disclosure">
                    <summary>Notifications</summary>
                    <Button
                      busy={busy}
                      onClick={async () => {
                        if (!("Notification" in window)) {
                          setNotice(
                            "This browser does not support desktop notifications. Use the inbox.",
                          );
                          return;
                        }
                        const result = await Notification.requestPermission();
                        setNotice(
                          result === "granted"
                            ? "Browser notifications allowed. Delivery still requires an open application or a configured push service."
                            : "Browser notifications remain off. The inbox is available.",
                        );
                      }}
                    >
                      Enable browser notification permission
                    </Button>

                    <Button
                      busy={busy}
                      onClick={() =>
                        call("preferences", {
                          organizationId,
                          email: true,
                          telegram: false,
                          analytics: false,
                          legalVersion: policyRelease.id,
                        })
                      }
                    >
                      Request email notifications
                    </Button>
                    <p>
                      Email stays unavailable until a verified sender is
                      connected.
                    </p>
                  </details>
                  }
                />
              )}
            </>
          )}
        </main>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {nav.slice(0, 2).map(([key, title]) => (
            <button
              className={
                mobileNavigationGroup(view) ===
                (key === "posts" ? "library" : key)
                  ? "active"
                  : ""
              }
              aria-current={
                mobileNavigationGroup(view) ===
                (key === "posts" ? "library" : key)
                  ? "page"
                  : undefined
              }
              key={key}
              onClick={() => go(key)}
            >
              <NavigationIcon name={key} />
              {key === "posts" ? "Library" : title}
            </button>
          ))}
          <button
            type="button"
            className="mobile-save"
            disabled={(readOnly && !demo) || !accessAvailable}
            onClick={() => {
              void openCapture();
            }}
          >
            <NavigationIcon name="save" />
            <span>Save</span>
          </button>
          <button
            aria-current={
              mobileNavigationGroup(view) === "projects" ? "page" : undefined
            }
            className={
              mobileNavigationGroup(view) === "projects" ? "active" : ""
            }
            onClick={() => go("projects")}
          >
            <NavigationIcon name="projects" />
            Work
          </button>
          <AccountMenu
            go={go}
            demo={demo}
            profile={profile}
            mobile
            active={mobileNavigationGroup(view) === "account"}
          />
        </nav>
      </div>
      {captureOpen && (
        <div className="modal-backdrop">
          <motion.dialog
            initial={
              interfaceMotion && pointerInput.current
              ? { opacity: 0.88, y: 3 }
                : false
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: interfaceMotion ? 0.13 : 0 }}
            ref={captureDialog}
            aria-labelledby="capture-title"
            className="capture-modal"
            {...captureBackdrop}
          >
            <div className="capture-heading">
              <h2 id="capture-title">Save a post</h2>
              <button
                type="button"
                className="asset-icon-button"
                aria-label="Close save dialog"
                onClick={() => setCaptureOpen(false)}
              >
                <X size={21} aria-hidden="true" />
              </button>
            </div>
            {noticeKind === "error" && notice && (
              <ErrorState title="Save needs attention" detail={notice} />
            )}
            <CaptureForm
              initialKind={captureStart.current}
              clipboardOffer={captureOffer}
              automaticClipboard={Boolean(viewerId && !localSnapshot && clipboardSaveEnabled(viewerId))}
              preparing={!demo && !captureOptions && !captureOptionsError}
              optionsError={captureOptionsError}
              onRetryOptions={() => {
                setCaptureOptionsError("");
                setCaptureRetry((value) => value + 1);
              }}
              devices={captureOptions?.devices}
              personalEnabled={captureOptions?.aiPreference?.personalAlphaEnabled}
              linkAnalysisEnabled={captureOptions?.aiPreference?.linkAnalysisEnabled}
              cloudEnabled={captureOptions?.aiPreference?.cloudAnalysisEnabled}
              preparedEnabled={captureOptions?.aiPreference?.preparedAnalysisEnabled}
              preferredRoute={captureOptions?.aiPreference?.processingRoute}
              workCloud={captureOptions?.aiPreference?.workCloud}
              onSetupNavigate={() => setCaptureOpen(false)}
              sharedDraft={captureDraft.current ?? sharedDraft}
              onDraftChange={(url: string | null) => {
                captureDraft.current = url;
                if (url === null) setSharedDraft("");
              }}
              demo={demo}
              organizationId={organizationId}
              call={call}
              onDone={(sourceId?: string) => {
                setCaptureOpen(false);
                setSharedDraft("");
                captureDraft.current = null;
                if (sourceId)
                  findSource({
                    _id: sourceId,
                    title: "Saved post",
                    state: "processing",
                    coverage: "metadata_only",
                  });
              }}
            />
          </motion.dialog>
        </div>
      )}
    </div>
  );
}
export function CaptureForm({
  demo,
  organizationId,
  call,
  onDone,
  devices = [],
  personalEnabled = false,
  linkAnalysisEnabled = false,
  cloudEnabled = false,
  preparedEnabled = false,
  preferredRoute,
  workCloud = null,
  onSetupNavigate,
  sharedDraft,
  onDraftChange,
  initialKind = "url",
  autoSubmit = false,
  automaticClipboard = false,
  clipboardOffer = "",
  preparing = false,
  optionsError = "",
  onRetryOptions,
}: any) {
  const analysisOptionsId = useId();
  const [kind, setKind] = useState(initialKind);
  const [showAnalysisOptions, setShowAnalysisOptions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [existingPost, setExistingPost] = useState<string>();
  const [saved, setSaved] = useState<{ id: string; detail: string }>();
  const captureForm = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const editedInput = useRef(false);
  const [autoLinkOverride, setAutoLink] = useState<string | undefined>(autoSubmit ? sharedDraft : undefined);
  const autoLink = autoLinkOverride ?? (automaticClipboard ? clipboardOffer : "");
  const autoAttempted = useRef("");
  const submitting = useRef(false);
  const operationKey = useRef<{ url: string; key: string } | null>(null);
  const [autoAnalyzeOverride, setAutoAnalyze] = useState<boolean>();
  const autoAnalyze = autoAnalyzeOverride ?? preferredRoute !== "save_only";
  const [routeOverride, setAnalysisRoute] = useState<string>();
  const analysisRoute = routeOverride ?? (
    preferredRoute === "local"
      ? "personal"
      : preferredRoute === "work_cloud"
        ? "work_cloud"
        : preferredRoute === "cloud"
          ? "cloud"
          : workCloud?.configured
              ? "work_cloud"
              : personalEnabled &&
                  devices.some(
                    (device: any) =>
                      device.personalOwned &&
                      device.state === "paired" &&
                      device.personalOnline &&
                      device.personalModels?.length,
                  )
                ? "personal"
                : cloudEnabled || preparedEnabled
                  ? "cloud"
                  : ""
  );
  const paired = devices.filter(
    (d: any) => d.personalOwned && d.state === "paired",
  );
  const eligible = paired.filter(
    (d: any) => d.personalOnline && d.personalModels?.length,
  );
  const [deviceOverride, setChosenDevice] = useState<string>();
  const chosenDevice = deviceOverride ?? (eligible.length === 1 ? id(eligible[0]) : "");
  const computer = eligible.find((d: any) => id(d) === chosenDevice);
  const [chosenModel, setChosenModel] = useState("");
  const effectiveModel =
    chosenModel ||
    computer?.personalModels.find((m: any) => m.slug === "gpt-6.2-sol")?.slug ||
    computer?.personalModels.find((m: any) => m.slug === "gpt-6.1-sol")?.slug ||
    computer?.personalModels[0]?.slug ||
    "";
  const personalAutomatic =
    personalEnabled &&
    analysisRoute === "personal" &&
    (kind === "url" || autoAnalyze) &&
    linkAnalysisEnabled;
  const cloudAutomatic =
    analysisRoute === "cloud" &&
    (cloudEnabled || (preparedEnabled && kind === "url")) &&
    (kind === "url" || autoAnalyze) &&
    (linkAnalysisEnabled || (preparedEnabled && kind === "url"));
  const workCloudAutomatic =
    analysisRoute === "work_cloud" && kind === "url" && workCloud?.available;
  const automatic = personalAutomatic || cloudAutomatic || workCloudAutomatic;
  const approval = {
    deviceId: chosenDevice,
    model: effectiveModel,
    effort: "high",
    useOwnPlan: true,
    maxComputeCredits: 10,
  };
  const checkAutomatic = async (f: FormData) => {
    if (
      analysisRoute === "work_cloud" &&
      (!workCloudAutomatic || !workCloud?.grantId || !workCloud?.grantVersion)
    )
      throw new Error(
        "Finish ChatGPT setup in Connections to start analysis.",
      );
    if (cloudAutomatic && f.get("cloudCredits") !== "on")
      throw new Error("Approve the processing-credit maximum before analysis.");
    if (!personalAutomatic) return;
    if (!computer || !effectiveModel || f.get("ownPlan") !== "on")
      throw new Error(
        "Choose your online computer and approve using your ChatGPT plan.",
      );
    const fresh = await call("checkPersonalSession", { organizationId });
    if (fresh !== true)
      throw new Error(
        "Sign in again before approving analysis. Your import preview is preserved.",
      );
  };
  const [manifest, setManifest] = useState<any>(null);
  const [importError, setImportError] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const [importOffset, setImportOffset] = useState(0);
  const importAbort = useRef<AbortController | null>(null);
  useEffect(() => () => importAbort.current?.abort(), []);
  useEffect(() => {
    const input = inputRef.current;
    if (!clipboardOffer || editedInput.current || !input || input.value) return;
    input.value = clipboardOffer;
    onDraftChange?.(clipboardOffer);
  }, [clipboardOffer, kind, onDraftChange]);
  useEffect(() => {
    if (preparing || optionsError || demo || !workCloudAutomatic ||
      !autoLink || autoAttempted.current === autoLink ||
      inputRef.current?.value !== autoLink || !cloudAcceptsLink(autoLink)) return;
    autoAttempted.current = autoLink;
    captureForm.current?.requestSubmit();
  }, [autoLink, demo, optionsError, preparing, workCloudAutomatic]);
  if (saved) return (
    <div className="capture-confirmed">
      <span className="capture-confirmed-icon"><Check size={24} aria-hidden="true" /></span>
      <output><strong>Post saved</strong><p>{saved.detail}</p></output>
      <button className="primary" type="button" onClick={() => onDone(saved.id)}>Open post</button>
    </div>
  );
  return (
    <form
      ref={captureForm}
      className="capture-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (preparing || optionsError) return;
        const f = new FormData(e.currentTarget);
        if (demo) {
          await call("capture", { synthetic: true });
          onDone();
          return;
        }
        if (kind === "import") {
          if (!preview || importBusy || previewBusy) return;
          setImportBusy(true);
          try {
            setImportError("");
            const { importBatch } =
              await import("../../../packages/instagram-import");
            await checkAutomatic(f);
            const batch = importBatch(
              preview.links,
              importOffset,
              automatic ? 5 : 500,
            );
            if (!batch.count) return;
            const result = await call("importLinks", {
              organizationId,
              key: crypto.randomUUID(),
              format: "json",
              text: batch.text,
              rightsAttested: true,
            });
            if (result) {
              setManifest((previous: any) => ({
                ...result,
                accepted: (previous?.accepted ?? 0) + result.accepted,
                duplicate: (previous?.duplicate ?? 0) + result.duplicate,
                invalid: (previous?.invalid ?? 0) + result.invalid,
                unsupported: (previous?.unsupported ?? 0) + result.unsupported,
                waiting: (previous?.waiting ?? 0) + result.waiting,
                entries: [
                  ...(previous?.entries ?? []),
                  ...result.entries.map((entry: any) => ({
                    ...entry,
                    row: importOffset + entry.row,
                  })),
                ],
              }));
              setImportOffset(importOffset + batch.count);
              if (automatic) {
                const sources = result.entries
                  .filter((entry: any) => entry.accepted && entry.sourceId)
                  .map((entry: any) => ({ id: entry.sourceId, generation: 0 }));
                if (sources.length) {
                  const queued = personalAutomatic
                    ? await call("approvePersonalBatch", {
                        ...approval,
                        sources,
                      })
                    : await call("processBatch", {
                        ids: sources.map((source: any) => source.id),
                        maxCredits: 10,
                      });
                  if (queued === undefined)
                    throw new Error(
                      "Your links were saved. Analysis was not approved; open their status to retry.",
                    );
                }
              }
            }
          } catch (error) {
            setImportError(
              error instanceof Error ? error.message : "Import failed.",
            );
          } finally {
            setImportBusy(false);
          }
          return;
        }
        if (submitting.current) return;
        const url = String(f.get("url") ?? "").trim();
        try {
          if (!demo) classifySourceUrl(url);
        } catch {
          setLinkError("Paste a supported post link. Use the original link from the platform.");
          e.currentTarget.querySelector<HTMLInputElement>('[name="url"]')?.focus();
          return;
        }
        if (operationKey.current?.url !== url)
          operationKey.current = { url, key: crypto.randomUUID() };
        const key = operationKey.current.key;
        submitting.current = true;
        setSaving(true);
        setLinkError("");
        setImportError("");
        try {
          const useWorkCloud = workCloudAutomatic && cloudAcceptsLink(url);
          if (analysisRoute !== "work_cloud" || useWorkCloud) await checkAutomatic(f);
          if (useWorkCloud) {
            const result = await call("captureWorkCloud", {
              organizationId,
              key,
              title: defaultLinkTitle,
              url,
              rightsAttested: true,
              grantId: workCloud.grantId,
              grantVersion: workCloud.grantVersion,
            });
            if (result?.sourceId) {
              onDraftChange?.(null);
              if (result.status === "existing_work_preserved")
                setExistingPost(result.sourceId);
              else setSaved({ id: result.sourceId, detail: result.status === "waiting_for_cloud_setup"
                ? "Complete your Assistant setup to start analysis."
                : result.status === "processing_blocked"
                ? "Analysis needs attention. Open the post for details."
                : result.status === "reused_shared_analysis" ? "Analysis is ready." : "Analysis requested." });
            }
            return;
          }
          const result = await call("saveLink", {
            organizationId,
            key,
            url,
          });
          const sourceId = result?.sourceId;
          if (!sourceId) return;
          onDraftChange?.(null);
          if (result.alreadySaved) {
            setExistingPost(sourceId);
            return;
          }
          if (personalAutomatic || cloudAutomatic) {
            const queued = personalAutomatic
              ? await call("approvePersonalBatch", {
                  ...approval,
                  sources: [
                    {
                      id: sourceId,
                      generation: 0,
                    },
                  ],
                })
              : preparedEnabled && kind === "url"
                ? await (async () => {
                    const quote = await call("preparedAnalysisQuote", {
                      sourceId,
                      executor: "gateway",
                    });
                    if (!quote || quote.maximumCredits > 11)
                      throw new Error(
                        "Review the current processing credit maximum.",
                      );
                    return call("preparedAnalysisStart", {
                      sourceId,
                      executor: "gateway",
                      key: `app-save-${sourceId}-${quote.generation}`,
                      quoteHash: quote.quoteHash,
                      maximumCredits: quote.maximumCredits,
                    });
                  })()
                : await call("process", { id: sourceId, maxCredits: 10 });
            if (queued === undefined) {
              setSaved({ id: sourceId, detail: "Analysis needs attention. Open the post for details." });
              return;
            }
          }
          setSaved({ id: sourceId, detail: personalAutomatic || cloudAutomatic
            ? "Analysis requested."
            : "Open the post to see the available analysis options." });
        } catch (error) {
          setImportError(
            error instanceof Error
              ? error.message
              : "The source could not be saved.",
          );
        } finally {
          submitting.current = false;
          setSaving(false);
        }
      }}
    >
      {kind === "import" && <div className="capture-secondary">
        <button
          type="button"
          disabled={saving || importBusy}
          onClick={() => setKind("url")}
        >
          <ArrowLeft size={16} aria-hidden="true" /> Save one post
        </button>
      </div>}
      {kind === "import" ? (
        <div className="form-grid">
          <label>
            Instagram ZIP, Saved JSON or HTML, or CSV links
            <input
              name="import"
              type="file"
              accept=".zip,.csv,.json,.html,.htm,application/zip,text/csv,application/json,text/html"
              required
              disabled={importBusy}
              onChange={async (event) => {
                importAbort.current?.abort();
                const controller = new AbortController();
                importAbort.current = controller;
                setPreview(null);
                setManifest(null);
                setImportOffset(0);
                setImportError("");
                const file = event.currentTarget.files?.[0];
                if (!file) {
                  setPreviewBusy(false);
                  return;
                }
                setPreviewBusy(true);
                try {
                  const { previewLinkFile, SAVED_TEXT_LIMIT } =
                    await import("../../../packages/instagram-import");
                  let next: ImportPreview;
                  if (/\.zip$/i.test(file.name)) {
                    const { previewInstagramZip } =
                      await import("../../../packages/instagram-zip");
                    next = await previewInstagramZip(file, controller.signal);
                  } else {
                    if (file.size > SAVED_TEXT_LIMIT)
                      throw new Error(
                        "Choose Saved metadata within 8 MB. For a larger account export, select its ZIP.",
                      );
                    next = previewLinkFile(
                      new TextDecoder("utf-8", { fatal: true }).decode(
                        await file.arrayBuffer(),
                      ),
                      file.name,
                    );
                  }
                  if (!controller.signal.aborted) {
                    setPreview(next);
                    if (!demo)
                      track("import_previewed", {
                        format: next.format,
                        count: next.links.length,
                      });
                  }
                } catch (error) {
                  if (!controller.signal.aborted)
                    setImportError(
                      error instanceof Error
                        ? error.message
                        : "Cannot read this export.",
                    );
                } finally {
                  if (!controller.signal.aborted) setPreviewBusy(false);
                }
              }}
            />
            <span className="fine">
              The export stays on this device. Only Saved links selected for
              import are sent to your workspace. ZIPs can be up to 3 GB; Saved
              metadata up to 8 MB per file. JSON is preferred. Messages and
              contacts are excluded.
            </span>
          </label>
          {previewBusy && (
            <output>Reading Saved metadata on this device...</output>
          )}
          {preview && (
            <section aria-label="Import preview">
              <h3>Review your import</h3>
              <p>
                {preview.format}: {preview.rows.length} records,{" "}
                {preview.links.length} distinct valid links,{" "}
                {preview.duplicates} repeated links, {preview.invalid} invalid,{" "}
                {preview.unsupported} unsupported.
              </p>
              <p>
                {preview.reels} Reel links; {preview.posts} post links with
                unverified media type. An export does not establish video access
                or complete Saved history. HTML dates are left unknown.
              </p>
              <p className="fine">
                Up to 500 links per batch, within your workspace allowance.{" "}
                {importOffset} of {preview.links.length} links submitted. Saving
                links uses no analysis credits. Permitted media or a transcript
                is still needed before analysis.
              </p>
              <ol>
                {preview.links
                  .slice(importOffset, importOffset + 10)
                  .map((link) => (
                    <li key={link.url}>
                      {link.title || "Saved Instagram link"}
                      <br />
                      <span className="fine">{link.url}</span>
                    </li>
                  ))}
              </ol>
            </section>
          )}
        </div>
      ) : (
        <div className="capture-link-field">
          <label htmlFor={`${analysisOptionsId}-post-link`}>Post link</label>
          <div className="capture-link-input">
            <input
            ref={inputRef}
            id={`${analysisOptionsId}-post-link`}
            name="url"
            type="url"
            autoComplete="url"
            defaultValue={sharedDraft ?? ""}
            onChange={(event) => {
              editedInput.current = true;
              setAutoLink("");
              setLinkError("");
              setExistingPost(undefined);
              onDraftChange?.(event.target.value);
            }}
            placeholder="Paste a link"
            aria-invalid={Boolean(linkError)}
            aria-describedby={linkError ? `${analysisOptionsId}-link-help` : undefined}
            required
            />
            <button type="button" className="icon-button" aria-label="Paste post link" disabled={saving} onClick={async () => {
              editedInput.current = true;
              const url = await clipboardPostLink();
              if (!inputRef.current) return;
              if (url) {
                inputRef.current.value = url;
                onDraftChange?.(url);
                setLinkError("");
                setExistingPost(undefined);
                setAutoLink(automaticClipboard ? url : "");
              } else {
                setLinkError("No supported post link on the clipboard.");
              }
              inputRef.current.focus();
            }}>
              <Clipboard size={18} aria-hidden="true" />
            </button>
          </div>
          {linkError && (
            <small id={`${analysisOptionsId}-link-help`} className="fine" role="alert">
              {linkError}
            </small>
          )}
        </div>
      )}
      {kind === "import" && <section className="capture-analysis" aria-label="Analysis settings">
        <div className="capture-analysis-heading">
          <div>
            <span className="capture-analysis-label">Analysis</span>
            <span className="capture-analysis-value">
              {analysisRoute === "work_cloud"
                ? "ChatGPT"
                : analysisRoute === "cloud"
                  ? "VibeScroll credits"
                  : analysisRoute === "personal"
                    ? "My computer"
                    : "Save now, analyze later"}
            </span>
          </div>
          <button
            type="button"
            className="capture-text-button"
            aria-expanded={showAnalysisOptions}
            aria-controls={analysisOptionsId}
            onClick={() => setShowAnalysisOptions(!showAnalysisOptions)}
          >
            {showAnalysisOptions ? "Done" : "Change"}
          </button>
        </div>
        <div id={analysisOptionsId} hidden={!showAnalysisOptions}>
          <TaskRuntimePicker
            compact
            organizationId={organizationId}
            value={
              analysisRoute === "personal"
                ? "local"
                : analysisRoute === "cloud"
                  ? "cloud"
                  : analysisRoute === "work_cloud"
                    ? "work_cloud"
                    : undefined
            }
            onChange={(value) => {
              if (value === "local") setAnalysisRoute("personal");
              if (value === "cloud") setAnalysisRoute("cloud");
              if (value === "work_cloud") setAnalysisRoute("work_cloud");
            }}
            serverAvailable={
              cloudEnabled || (preparedEnabled && kind === "url")
            }
            workCloudAvailable={!!workCloud?.available && kind === "url"}
            workCloudConfigured={workCloud?.configured}
            localAvailable={personalEnabled}
            localConfigured={paired.length > 0}
            localStatus={
              eligible.length
                ? "check_before_running"
                : paired.some((device: any) => device.personalOnline)
                  ? "setup_required"
                  : paired.length
                    ? "offline"
                    : "setup_required"
            }
            disabled={saving || importBusy}
            onSetupNavigate={onSetupNavigate}
          />
        </div>
      </section>}
      {personalEnabled &&
        analysisRoute === "personal" &&
        linkAnalysisEnabled && (
          <section
            className="upload-analysis form-grid"
            aria-label="Automatic analysis"
          >
            {kind === "import" && <label className="check">
              <input
                type="checkbox"
                checked={autoAnalyze}
                onChange={(e) => setAutoAnalyze(e.target.checked)}
              />
              Transcribe and analyze automatically
            </label>}
            {(kind === "url" || autoAnalyze) && (
              <>
                <fieldset className="capture-radio-group">
                  <legend>Computer</legend>
                  <span className="capture-radio-list">
                    {eligible.map((d: any) => (
                      <label className="check" key={id(d)}>
                        <input
                          type="radio"
                          name="captureComputer"
                          value={id(d)}
                          checked={chosenDevice === id(d)}
                          onChange={() => {
                            setChosenDevice(id(d));
                            setChosenModel("");
                          }}
                        />
                        {d.name}
                      </label>
                    ))}
                    {!eligible.length && (
                      <span className="fine">
                        Connect an online computer in Account.
                      </span>
                    )}
                  </span>
                </fieldset>
                <fieldset className="capture-radio-group">
                  <legend>ChatGPT model</legend>
                  <span className="capture-radio-list">
                    {!computer && (
                      <span className="fine">Choose a computer first.</span>
                    )}
                    {computer?.personalModels.map((m: any) => (
                      <label className="check" key={m.slug}>
                        <input
                          type="radio"
                          name="captureModel"
                          value={m.slug}
                          checked={effectiveModel === m.slug}
                          onChange={() => setChosenModel(m.slug)}
                        />
                        {m.displayName}
                      </label>
                    ))}
                  </span>
                </fieldset>
                <label className="check">
                  <input name="ownPlan" type="checkbox" required />
                  Use my ChatGPT plan with high reasoning. Reserve up to 10
                  compute credits per video
                  {kind === "import" ? ", up to five videos per batch" : ""}.
                </label>
                <p className="fine">
                  Audio is transcribed locally on your laptop. Sampled frames
                  and the transcript go to your connected OpenAI account. No
                  paid AI fallback.
                </p>
              </>
            )}
          </section>
        )}
      {analysisRoute === "cloud" &&
        (cloudEnabled || (preparedEnabled && kind === "url")) &&
        (linkAnalysisEnabled || (preparedEnabled && kind === "url")) && (
          <section
            className="upload-analysis form-grid"
            aria-label="Automatic cloud analysis"
          >
            {kind === "import" && <label className="check">
              <input
                type="checkbox"
                checked={autoAnalyze}
                onChange={(e) => setAutoAnalyze(e.target.checked)}
              />
              Transcribe and analyze automatically
            </label>}
            {(kind === "url" || autoAnalyze) && (
              <label className="check">
                <input name="cloudCredits" type="checkbox" required />
                Use cloud processing, up to{" "}
                {preparedEnabled && kind === "url" ? 11 : 10} credits per source
                {kind === "import" ? ", up to five sources per batch" : ""}. No
                personal-plan or paid AI fallback.
              </label>
            )}
          </section>
        )}
      {automatic && !workCloudAutomatic && !cloudAutomatic && (
        <p className="fine capture-help">Keep your paired laptop on until analysis finishes.</p>
      )}
      {optionsError && <div role="alert" className="capture-options-error">
        <p>{optionsError}</p>
        {onRetryOptions && optionsError.startsWith("Could not check") && (
          <button type="button" className="secondary" onClick={onRetryOptions}>Try again</button>
        )}
      </div>}
      {existingPost ? (
        <div className="row wrap">
          <output>Already saved</output>
          <button type="button" className="primary" onClick={() => onDone(existingPost)}>Open post</button>
        </div>
      ) : <button
        className="primary"
        disabled={
          saving || preparing || Boolean(optionsError) ||
          (kind === "import" &&
            (previewBusy ||
              importBusy ||
              !preview?.links.length ||
              importOffset >= preview.links.length))
        }
        aria-busy={preparing || saving || undefined}
      >
        {kind === "import"
            ? importBusy
              ? "Importing links..."
              : preview?.links.length && importOffset >= preview.links.length
                ? "Import complete"
                : automatic
                  ? "Import and analyze reviewed links"
                  : importOffset
                    ? "Import next batch"
                    : "Import reviewed links"
            : saving
              ? "Saving..."
              : "Save"}
      </button>}
      {importError && (
        <div role="alert" className="form-grid">
          <p>{importError}</p>
          {importError.startsWith("Sign in again") && (
            <a
              className="button"
              href={`/sign-in?reauth=true&returnTo=${encodeURIComponent(`/app?workspace=${organizationId}`)}`}
            >
              Sign in again
            </a>
          )}
        </div>
      )}
      {manifest && (
        <section aria-label="Import manifest">
          <output>
            {manifest.accepted} saved, {manifest.duplicate} duplicates,{" "}
            {manifest.invalid} invalid, {manifest.unsupported} unsupported,{" "}
            {manifest.waiting} waiting. Analysis credits charged:{" "}
            {manifest.analysisCreditsCharged}.
          </output>
          <ol>
            {manifest.entries.map((entry: any) => (
              <li key={entry.row}>
                Row {entry.row}: {entry.status}
                {entry.message ? `. ${entry.message}` : ""}
              </li>
            ))}
          </ol>
        </section>
      )}
    </form>
  );
}
function revealPostEvidence(anchor: string) {
  const disclosure = document.getElementById("post-settings-evidence");
  const target = document.getElementById(anchor);
  if (!(disclosure instanceof HTMLDetailsElement) || !target) return;
  disclosure.open = true;
  if (target instanceof HTMLDetailsElement) target.open = true;
  target.scrollIntoView({ block: "start" });
  target.focus({ preventScroll: true });
}

export function SourceDetail({
  source,
  authoritative = false,
  readOnly,
  busy,
  canSuggestCategories,
  canRepairEvidence = false,
  onRefresh,
  demo,
  localPreview = false,
  org,
  repos = [],
  projectSuggestions,
  devices,
  personalEnabled,
  linkAnalysisEnabled,
  cloudEnabled,
  call,
  strictCall,
  journey,
  onProposal,
}: any) {
  const [detail, setDetail] = useState(source);
  const [detailLoading, setDetailLoading] = useState(!demo && !authoritative);
  const [excludedInsights, setExcludedInsights] = useState<string[]>([]);
  const [viewFrame, setViewFrame] = useState<string>();
  const [allFrames, setAllFrames] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState("");
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [manualCloudOpen, setManualCloudOpen] = useState(false);
  const [publicationMounted, setPublicationMounted] = useState(false);
  const [postSettingsOpen, setPostSettingsOpen] = useState(false);
  const [settingsAnchor, setSettingsAnchor] = useState<string | null>(null);
  const [expandedInsight, setExpandedInsight] = useState<number | null>(0);
  const [cloudRequestError, setCloudRequestError] = useState("");
  const [cloudRetrying, setCloudRetrying] = useState(false);
  const [cloudRefreshing, setCloudRefreshing] = useState(false);
  const attemptedAutomaticRetry = useRef(false);
  const transcript = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const anchor = window.location.hash.slice(1);
    if (anchor === "post-settings") setPostSettingsOpen(true);
    if (["post-settings-evidence", "source-transcript", "source-caption"].includes(anchor))
      revealPostEvidence(anchor);
  }, []);
  const [quickApplyHost, setQuickApplyHost] = useState<HTMLSpanElement | null>(null);
  const applyRef = useRef<ApplyToPost>(null);
  const [engagement, setEngagement] = useState<FeedEngagement>();
  function openPostSettings(anchor: string) {
    setSettingsAnchor(anchor);
    setPostSettingsOpen(true);
  }
  useEffect(() => {
    if (!postSettingsOpen || !settingsAnchor) return;
    const timer = setTimeout(() => {
      const target = document.getElementById(settingsAnchor);
      if (target) {
        if (target instanceof HTMLDetailsElement) target.open = true;
        target.scrollIntoView({ block: "start" });
        target.focus({ preventScroll: true });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [postSettingsOpen, settingsAnchor]);

  const cloudSpeechSegments =
    detail.preparedService?.transcript ??
    (isCloudObservedMedia(detail.orderedMedia?.post)
      ? detail.orderedMedia.post.segments
      : (detail.sharedCloud?.transcript ?? null));
  const sourceId = id(source);
  const loadEngagement = useEffectEvent(async () => {
    const items = await strictCall?.("postEngagementRead", { organizationId: org, sourceIds: [sourceId] });
    return items?.find((item: FeedEngagement & { sourceId: string }) => item.sourceId === sourceId) as FeedEngagement | undefined;
  });
  useEffect(() => {
    if (demo || detail.state !== "ready") return;
    let active = true;
    void loadEngagement().then((incoming) => {
      if (!active || !incoming) return;
      setEngagement((current) => current?.scopeKey === incoming.scopeKey && current.revision > incoming.revision ? current : incoming);
    }).catch(() => {});
    return () => { active = false; };
  }, [demo, detail.state, org, sourceId]);
  const reaction = usePostReaction({
    organizationId: org,
    sourceId,
    engagement: detail.state === "ready" ? engagement : undefined,
    readOnly,
    call: strictCall,
    onLikeStarted: () => applyRef.current?.open(),
    onReaction: (update) => setEngagement((current) => {
      if (!current || current.scopeKey !== update.scopeKey || current.revision > update.revision) return current;
      return {
        ...current,
        ...update,
        likes: update.likes ?? Math.max(0, current.likes + Number(update.liked) - Number(current.liked)),
      };
    }),
  });
  async function refreshCloudStatus() {
    setCloudRefreshing(true);
    try {
      const response = await fetch(
        `/api/source/${sourceId}?organizationId=${encodeURIComponent(org)}`,
        { cache: "no-store" },
      );
      if (workspaceReadDenied(response) || response.status === 404) {
        setDetail({ _id: sourceId, state: "deleted", error: "This post is unavailable." });
        return;
      }
      if (!response.ok)
        throw new Error("Status unavailable");
      const current = await response.json();
      if (current._id !== sourceId) throw new Error("Unexpected post");
      setDetail(current);
      if (current.personalAnalysis?.state !== "unknown" &&
          current.pendingAnalysisAttemptState !== "unknown") {
        setCloudRequestError("");
      }
    } catch {
      setCloudRequestError("The latest post status could not be checked. Try refreshing its status again.");
    } finally {
      setCloudRefreshing(false);
    }
  }
  const automaticCloudRetryEligible =
    !demo && !readOnly && !detailLoading && !busy &&
    detail.workCloudRetryEligible === true &&
    detail.workCloudLinkSetup?.monitorReady === true &&
    detail.workCloudLinkSetup.serverPrepared === false &&
    Number.isSafeInteger(detail.generation) &&
    Number.isSafeInteger(detail.updatedAt);
  const retryUnclaimedCloud = useEffectEvent(async () => {
    if (!automaticCloudRetryEligible || attemptedAutomaticRetry.current ||
        typeof document === "undefined" || document.visibilityState !== "visible") return;
    const storageKey = `vibescroll:auto-cloud-retry:${sourceId}`;
    try {
      if (sessionStorage.getItem(storageKey)) return;
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // Automatic requests need a local check to stay quiet when a post is reopened.
      return;
    }
    attemptedAutomaticRetry.current = true;
    setCloudRetrying(true);
    try {
      await (strictCall ?? call)("retrySavedWorkCloud", {
        sourceId,
        generation: detail.generation,
        revision: detail.updatedAt,
        key: `auto-unclaimed-${sourceId}`,
      });
      onRefresh?.();
    } catch {
      setCloudRequestError("The retry was not confirmed. Refresh the post status before starting another request.");
    } finally {
      setCloudRetrying(false);
    }
  });
  useEffect(() => {
    if (!automaticCloudRetryEligible || typeof document === "undefined") return;
    const timer = setTimeout(() => void retryUnclaimedCloud(), 1800);
    const whenVisible = () => {
      if (document.visibilityState === "visible")
        void retryUnclaimedCloud();
    };
    document.addEventListener("visibilitychange", whenVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", whenVisible);
    };
  }, [automaticCloudRetryEligible]);
  const liveVersion = useRef<string | undefined>(undefined);
  useSourceLive(sourceId, !demo, (next) => {
    if (!next) {
      setDetail({
        _id: sourceId,
        state: "deleted",
        error: "This post is unavailable.",
      });
      void onRefresh?.();
      return;
    }
    setDetail((previous: any) =>
      previous._id === next._id
        ? {
            ...previous,
            ...next,
            personalMedia: next.personalMedia
              ? { ...previous.personalMedia, ...next.personalMedia }
              : previous.personalMedia,
          }
        : previous,
    );
    const version = `${next.selectedAnalysisVersionId}:${next.personalMedia?.versionId}`;
    if (liveVersion.current !== undefined && liveVersion.current !== version)
      void onRefresh?.();
    liveVersion.current = version;
  });
  const proposalRevision = (source.proposals ?? [])
    .map(
      (proposal: any) =>
        `${id(proposal)}:${proposal.updatedAt}:${proposal.version}:${proposal.review}`,
    )
    .sort()
    .join("|");
  const sourceRevision = `${source.generation}:${source.updatedAt}:${source.linkPreview?.updatedAt}:${source.personalAnalysis?.state}:${source.personalAnalysis?.stage}:${source.personalAnalysis?.leaseUntil}:${source.workCloudSaveIntent?.expiresAt}:${source.analysisSelectionRevision}:${source.personalMedia?.versionId}:${source.pendingAnalysisAttemptId}:${source.pendingAnalysisAttemptState}:${source.sharedCloud?.recommendationRevision}:${source.sharedCloud?.notesUpdatedAt}:${source.analysisVersion?.id}:${proposalRevision}:${workCloudHandoffKey(source.workCloudHandoff)}`;
  const [retentionTime, setRetentionTime] = useState(Date.now);
  const progressSource =
    source.generation > detail.generation ||
    source.updatedAt > detail.updatedAt ||
    (source.generation === detail.generation &&
      source.updatedAt === detail.updatedAt &&
      source.state !== detail.state)
      ? source
      : detail;
  const retentionDeadline = Math.min(
    source.sourceRetentionUntil ?? Infinity,
    detail.sourceRetentionUntil ?? Infinity,
  );
  const statusDeadline = Math.min(
    retentionDeadline,
    sourceProgressDeadline(progressSource),
  );
  useEffect(() => {
    if (demo || !Number.isFinite(statusDeadline)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      if (!active) return;
      const remaining = statusDeadline - Date.now();
      if (remaining > 0)
        timer = setTimeout(check, Math.min(remaining, 2147483647));
      else setRetentionTime(Date.now());
    };
    check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [demo, statusDeadline]);
  const savedFrames = sourceEvidenceFrames(detail, retentionTime);
  const orderedSlides = orderedFeedMedia(detail);
  const showCarousel = orderedSlides.length > 1 || orderedSlides.some((s) => s.kind === "image");
  const untimedImages =
    (savedFrames.length > 0 &&
      savedFrames.every((frame: any) => frame.mediaKind === "image")) ||
    (detail.coverage === "visual_only" &&
      savedFrames.length > 1 &&
      savedFrames.every((frame: any) => frame.startMs === 0));
  const imageLabel = (frameId: string) => {
    const position = savedFrames.findIndex(
      (frame: any) => frame.id === frameId,
    );
    return position < 0 ? "Image" : `Image ${position + 1}`;
  };
  const frameLabel = (frame: any) =>
    frame.sourceAssetId
      ? `Attachment ${frame.sourceAssetIndex + 1} · ${frame.mediaKind === "image" ? "Image" : `${(frame.startMs / 1000).toFixed(1)}s`}`
      : untimedImages
        ? imageLabel(frame.id)
        : `${(frame.startMs / 1000).toFixed(1)}s`;
  const insightIds = (detail.analysis?.insights ?? [])
    .map((i: any) => i.id)
    .filter((key: string) => !excludedInsights.includes(key));
  const selection =
    JSON.stringify(detail.repositorySelection?.insightIds) ===
    JSON.stringify(insightIds)
      ? detail.repositorySelection
      : undefined;
  useEffect(() => {
    if (demo) return;
    if (authoritative) {
      setDetail(source);
      setDetailLoading(false);
      return;
    }
    const abort = new AbortController();
    fetch(`/api/source/${sourceId}?organizationId=${encodeURIComponent(org)}`, {
      cache: "no-store",
      signal: abort.signal,
    })
      .then(async (response) => {
        if (abort.signal.aborted) return;
        if (workspaceReadDenied(response) || response.status === 404) {
          setDetail({ _id: sourceId, state: "deleted", error: "This post is unavailable." });
          return;
        }
        if (
          !response.ok ||
          !response.headers.get("content-type")?.includes("application/json")
        )
          throw new Error("Source unavailable");
        const next = await response.json();
        if (!abort.signal.aborted) setDetail(next);
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          setDetail((current: any) => ({
            ...current,
            error: "Could not refresh this post. Try again in a moment.",
          }));
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setDetailLoading(false);
      });
    return () => abort.abort();
    // The workspace projection is a new object after every poll. Reload private
    // evidence only when this source or its linked proposal revision changes.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceId, sourceRevision, org, demo, authoritative]);
  const sourceInsights =
    detail.analysis?.insights ??
    (demo
      ? detail.mainPoints?.map((title: string, index: number) => ({
          id: `demo-insight-${index}`,
          title,
          claim: title,
          evidence: [],
        }))
      : []) ??
    [];
  const insights = sourceInsights.map((insight: any) => ({
    ...insight,
    evidence: (insight.evidence ?? []).map((ref: any) =>
      cloudCitationForDisplay(detail, ref, retentionTime),
    ),
  }));
  const insightKeys = JSON.stringify(sourceInsights.map((insight: { id?: string }) => insight.id ?? ""));
  useEffect(() => {
    if (typeof location === "undefined") return;
    let frame = 0;
    const reveal = () => {
      const requested = new URLSearchParams(location.hash.slice(1)).get("insight");
      if (!requested) return;
      const index = (JSON.parse(insightKeys) as string[]).indexOf(requested);
      if (index < 0) return;
      setExpandedInsight(index);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(
          `[data-insight-id="${CSS.escape(requested)}"]`,
        )?.scrollIntoView({ block: "nearest", behavior: "instant" });
      });
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", reveal);
    };
  }, [insightKeys, detailLoading]);
  const summary =
    detail.summary ??
    (["queued", "processing"].includes(detail.state)
      ? "Analysis is underway."
      : "No analysis yet.");
  const displayedCategories = detail.categoryNames?.length
    ? detail.categoryNames
    : (detail.categoryKeys?.length ? detail.categoryKeys : postTopics(detail))
        .map(postTopicName);
  const displayedCategoryKeys: string[] = detail.categoryKeys?.length ? detail.categoryKeys : postTopics(detail);
  const eligibleProjects = repos
    .filter((repository: any) => repository.enabled && repository.confirmed && repository.status === "connected")
    .map((repository: any) => ({ id: id(repository), name: repository.fullName }));
  const canCompose = Boolean(insights[0] && detail.analysisVersion?.id && eligibleProjects.length);
  const sourceProposals: FeedProposal[] = (detail.proposals ?? []).map((proposal: any) => ({
    id: id(proposal),
    title: proposal.title,
    projectId: proposal.repositoryId,
    projectName: repos.find((repository: any) => id(repository) === proposal.repositoryId)?.fullName ?? "Project",
    version: proposal.version,
    review: proposal.review,
    disposition: proposal.disposition,
    currentProblem: proposal.detail?.currentProblem,
    proposedChange: proposal.detail?.proposedChange,
    steps: proposal.detail?.steps,
    acceptanceCriteria: proposal.detail?.acceptanceCriteria ?? [],
  }));
  const citedFrames = new Set(
    insights.flatMap((i: any) =>
      (i.evidence ?? [])
        .filter((e: any) => e.kind === "frame")
        .map((e: any) => e.id),
    ),
  );
  const highlightedFrames = savedFrames.filter((frame: any) =>
    citedFrames.has(frame.id),
  );
  const visibleFrames = allFrames
    ? savedFrames
    : highlightedFrames.length
      ? highlightedFrames.slice(0, 8)
      : savedFrames.slice(0, 4);
  if (!demo && retentionDeadline <= Math.max(retentionTime, Date.now()))
    return (
      <section className="panel">
        <p>This source is unavailable or its retained evidence has expired.</p>
      </section>
    );
  const postTools = (
    <div className="post-reader-tools">
      <SettingsPanel
        title="Post settings"
        triggerLabel="Post settings"
        variant="post"
        showTriggerLabel
        open={postSettingsOpen}
        onOpenChange={(open) => {
          setPostSettingsOpen(open);
          if (!open) setSettingsAnchor(null);
        }}
      >
        <section className="post-settings-group" aria-label="Analysis and history">
          <h3>Analysis and history</h3>
          {!demo && !detailLoading && detail.kind === "url" && (
            <div id="post-managed-analysis" tabIndex={-1}>
            <PreparedAnalysisControl
              key={sourceId}
              sourceId={sourceId}
              ready={detail.state === "ready"}
              revision={sourceRevision}
              showAvailability={settingsAnchor === "post-managed-analysis"}
              disabled={
                readOnly ||
                busy ||
                cloudRetrying ||
                detail.personalAnalysis?.state === "unknown" ||
                detail.personalMedia?.state === "unknown" ||
                ["queued", "running", "unknown"].includes(detail.pendingAnalysisAttemptState) ||
                ["processing", "queued"].includes(detail.state)
              }
              call={strictCall ?? call}
              onChange={() => onRefresh?.()}
            />
            </div>
          )}
          {!demo &&
            !detailLoading &&
            detail.state === "ready" &&
            (isCloudObservedMedia(detail.orderedMedia?.post) ||
              detail.preparedService ||
              detail.sharedCloud) && (
              <AnalysisHistory
                key={sourceId}
                sourceId={sourceId}
                revision={sourceRevision}
                disabled={readOnly || busy}
                reanalysisDisabled={!detail.workCloudMediaEnabled}
                recommendationMode={detail.sharedCloud?.selectionMode}
                call={strictCall ?? call}
                onChange={() => onRefresh?.()}
              />
            )}
          <details className="source-notes">
            <summary>Analysis notes</summary>
            {!!detail.analysis?.warnings?.length && (
              <section aria-label="Analysis limitations">
                <h3>Limitations and uncertainty</h3>
                <ul>
                  {detail.analysis.warnings.map(
                    (warning: string, index: number) => (
                      <li key={index}>{warning}</li>
                    ),
                  )}
                </ul>
              </section>
            )}
            {detail.url && (
              <a href={detail.url} target="_blank" rel="noopener noreferrer">
                Original source
              </a>
            )}
            <p className="fine">
              {detail.createdAt
                ? `Captured ${new Date(detail.createdAt).toLocaleString()}.`
                : demo
                  ? "Synthetic example."
                  : "Added date unavailable."}
              {detail.originalSavedAt
                ? ` Original save date supplied by the import: ${new Date(detail.originalSavedAt).toLocaleString()}.`
                : " Original save date unknown."}{" "}
              {detail.publishedAt
                ? `Post published ${new Date(detail.publishedAt).toLocaleString()}.`
                : "Post publication date unavailable."}
            </p>
          </details>{" "}
          {!demo &&
            !detailLoading &&
            detail.state === "ready" &&
            detail.analysisHash && (
              <AnalysisReview
                key={`${sourceId}:${detail.generation}:${detail.analysisHash}`}
                sourceId={sourceId}
                generation={detail.generation}
                analysisHash={detail.analysisHash}
                initial={detail.analysisReview}
                disabled={readOnly || busy}
                call={call}
                onSaved={(review) =>
                  setDetail((current: any) => ({
                    ...current,
                    analysisReview: review,
                  }))
                }
              />
            )}
          {!demo &&
            canRepairEvidence &&
            !readOnly &&
            detail.personalAnalysis?.executor === "work_cloud" &&
            detail.personalAnalysis.state === "completed" &&
            isCloudObservedMedia(detail.orderedMedia?.post) &&
            detail.orderedMedia.post.frames.length > savedFrames.length && (
              <details className="source-notes">
                <summary>Restore missing screenshots</summary>
                <p>
                  Restore the exact retained screenshots while preserving this
                  analysis. A connected Cloud task must perform the bounded
                  repair.
                </p>
                {detail.personalAnalysis.cloud.media?.evidenceRepair ? (
                  <p>
                    Evidence repair:{" "}
                    {detail.personalAnalysis.cloud.media.evidenceRepair.state}.
                    Review that attempt before starting another.
                  </p>
                ) : (
                  <Button
                    busy={busy}
                    onClick={async () => {
                      const result = await call(
                        "workCloudEvidenceRepairApprove",
                        {
                          sourceId,
                          generation: detail.generation,
                          preparationHash:
                            detail.personalAnalysis.cloud.media.preparationHash,
                          acknowledged: true,
                        },
                      );
                      if (result) await onRefresh?.();
                    }}
                  >
                    Approve screenshot repair
                  </Button>
                )}
              </details>
            )}
        </section>
        <section className="post-settings-group" aria-label="Post and library">
          <h3>Post and library</h3>
          {detail.privateLibrary && !demo && !detailLoading && (
            <section
              className="panel source-notes"
              aria-label="Private space filing"
            >
              <h2>File this post</h2>
              <p className="fine">
                Personal and Business are views of your private library. Filing
                never shares this post or runs another analysis.
              </p>
              <div className="row">
                {(["personal", "business"] as const).map((space) => (
                  <label key={space} className="check">
                    <input
                      type="checkbox"
                      checked={(detail.spaces ?? []).includes(space)}
                      disabled={readOnly || busy}
                      onChange={async (event) => {
                        const spaces = event.target.checked
                          ? [...(detail.spaces ?? []), space]
                          : (detail.spaces ?? []).filter(
                              (s: string) => s !== space,
                            );
                        const result = await call("fileSourceSpaces", {
                          organizationId: org,
                          sourceId,
                          spaces,
                        });
                        if (result)
                          setDetail((old: any) => ({
                            ...old,
                            spaces: result.spaces,
                          }));
                      }}
                    />
                    {space === "personal" ? "Personal" : "Business"}
                  </label>
                ))}
              </div>
            </section>
          )}
          {detail.privateLibrary && !demo && !detailLoading && (
            <TeamKnowledgeSharing
              key={sourceId}
              organizationId={org}
              source={detail}
              call={call}
              readOnly={readOnly}
            />
          )}
          <details
            className="panel source-notes"
            onToggle={(e) => {
              if (e.currentTarget.open)
                setCategoryDraft(
                  (detail.categoryNames ?? [])
                    .filter(
                      (_: string, index: number) =>
                        !detail.categoryKeys?.[index]?.startsWith("domain_"),
                    )
                    .join(", "),
                );
            }}
          >
            <summary>
              Categories
              {detail.categoryNames?.length
                ? ` (${detail.categoryNames.length})`
                : ""}
            </summary>
            {!readOnly && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const names = categoryDraft
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const result = await call("assignCategories", {
                    id: sourceId,
                    names,
                  });
                  if (result?.saved)
                    setDetail({
                      ...detail,
                      categoryNames: result.names,
                      categoryKeys: result.keys,
                    });
                }}
              >
                <label>
                  Separate categories with commas
                  <input
                    value={categoryDraft}
                    maxLength={400}
                    onChange={(e) => setCategoryDraft(e.target.value)}
                    placeholder="Music, Reading, Product design"
                  />
                </label>
                <button
                  type="submit"
                  className="secondary"
                  disabled={busy}
                  aria-busy={busy || undefined}
                >
                  {busy ? "Saving…" : "Save categories"}
                </button>
              </form>
            )}
            {!demo && canSuggestCategories && !!detail.categoryKeys?.length && (
              <details>
                <summary>Suggest a shared category</summary>
                <p className="fine">
                  Only this category name is submitted for review. Your videos and
                  insights stay private. Workspace owners and admins can submit.
                </p>
                {detail.categoryKeys.map((key: string, index: number) => (
                  <Button
                    key={key}
                    busy={busy}
                    onClick={() =>
                      call("suggestCategory", { organizationId: org, key })
                    }
                  >
                    Suggest {detail.categoryNames[index]}
                  </Button>
                ))}
              </details>
            )}
          </details>
          {detail.state === "needs_upload" &&
            !detail.currentRevisionId &&
            !["github_repository", "reddit_thread"].includes(
              detail.sourceType,
            ) && (
              <p className="fine">
                The original link is saved. Complete source media has not
                been retrieved.
              </p>
            )}
          <details className="panel" hidden={Boolean(detail.publicImportId)}>
            <summary>Edit summary, tags and transcript correction</summary>
            <form
              key={`${id(source)}:${detail.updatedAt}`}
              className="form-grid"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                await call("editSource", {
                  id: id(source),
                  summary: f.get("summary"),
                  tags: String(f.get("tags") ?? "")
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                  ...(f.get("correction")
                    ? { correctedText: f.get("correction") }
                    : {}),
                });
              }}
            >
              <label>
                Summary
                <textarea
                  name="summary"
                  maxLength={1500}
                  defaultValue={detail.summary ?? ""}
                />
              </label>
              <label>
                Tags, separated by commas
                <input name="tags" defaultValue={detail.tags?.join(", ") ?? ""} />
              </label>
              <label
                hidden={Boolean(
                  detail.currentRevisionId ||
                  detail.publicImportId ||
                  ["github_repository", "reddit_thread"].includes(
                    detail.sourceType,
                  ),
                )}
              >
                Transcript correction, retained beside the original
                <textarea
                  name="correction"
                  disabled={Boolean(
                    detail.currentRevisionId ||
                    detail.publicImportId ||
                    ["github_repository", "reddit_thread"].includes(
                      detail.sourceType,
                    ),
                  )}
                  maxLength={60000}
                  defaultValue={detail.analysis?.correctedText ?? ""}
                />
              </label>
              <button className="primary">Save source edits</button>
            </form>
          </details>
          {detail.catalogContributionAvailable && (
            <CloudCatalogContribution
              key={`${sourceId}:${detail.analysisVersion.id}`}
              sourceId={sourceId}
              versionId={detail.analysisVersion.id}
              disabled={readOnly || busy}
              call={strictCall ?? call}
            />
          )}
        </section>
        <section className="post-settings-group" aria-label="Project tools">
          <h3>Project tools</h3>
          <section className="panel" aria-label="Advanced project evaluation">
            <h2>Applies to your projects</h2>
            {detail.analysisVersion &&
              detail.analysisVersion.provenance !== "legacy_recorded" && (
                <p>
                  Project actions below remain bound to the original analysis.
                  Existing project reviews keep their original evidence. Select
                  the original analysis before starting a new project evaluation.
                </p>
              )}
            <fieldset
              disabled={
                readOnly ||
                busy ||
                (detail.analysisVersion &&
                  detail.analysisVersion.provenance !== "legacy_recorded")
              }
              style={{ border: 0, padding: 0, minWidth: 0 }}
            >
              <a
                href="/help/evaluate-an-idea-for-a-project"
                target="_blank"
                rel="noopener noreferrer"
              >
                Review project context and alternatives
              </a>
              {detail.analysis?.insights?.length > 0 && (
                <>
                  <p>
                    Use{" "}
                    {insightIds.length === detail.analysis.insights.length
                      ? "the whole post"
                      : `${insightIds.length} selected main points`}
                    .
                  </p>
                  <details className="point-selection">
                    <summary>Advanced · choose main points</summary>
                    {detail.analysis.insights.map((insight: any) => (
                      <label key={insight.id}>
                        <input
                          type="checkbox"
                          checked={!excludedInsights.includes(insight.id)}
                          onChange={(event) =>
                            setExcludedInsights((old) =>
                              event.target.checked
                                ? old.filter((key) => key !== insight.id)
                                : [...old, insight.id],
                            )
                          }
                        />
                        {insight.title}
                      </label>
                    ))}
                  </details>
                  <button
                    className="secondary"
                    disabled={busy || readOnly || !insightIds.length}
                    onClick={() =>
                      call("suggestRepositories", {
                        id: id(source),
                        insightIds,
                        maxCredits: 10,
                      })
                    }
                  >
                    Find up to five plausible projects, maximum 10 credits
                  </button>
                  <p className="fine">
                    This selection uses confirmed business profiles. It does not
                    establish implementation fit or approve coding. Evaluate a
                    project separately to inspect repository evidence.
                  </p>
                  {selection && (
                    <div>
                      <p>
                        {selection.candidates.length
                          ? "Possible project matches"
                          : "No plausible project match"}
                      </p>
                      {selection.noFitReason && <p>{selection.noFitReason}</p>}
                      {selection.candidates.map((candidate: any) => (
                        <article key={candidate.repositoryId}>
                          <h3>
                            {repos.find(
                              (repo: any) => id(repo) === candidate.repositoryId,
                            )?.fullName ?? "Selected project"}
                          </h3>
                          <p>{candidate.reason}</p>
                          <button
                            className="secondary"
                            disabled={busy || readOnly || !insightIds.length}
                            onClick={() =>
                              call("match", {
                                id: id(source),
                                repositoryId: candidate.repositoryId,
                                insightIds,
                                maxCredits: 10,
                              })
                            }
                          >
                            Evaluate inspected repository, maximum 10 credits
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
              {detail.matches?.map((m: any) => (
                <article key={m.repositoryId}>
                  <h3>{label(m.disposition)}</h3>
                  <p>{m.reason}</p>
                </article>
              ))}
              {detail.proposals?.map((p: any) => (
                <button
                  className="secondary"
                  key={id(p)}
                  onClick={() => onProposal(p)}
                >
                  {p.title} · {label(p.disposition)}
                </button>
              ))}
              {repos.map((r: any) => (
                <button
                  className="secondary"
                  key={id(r)}
                  disabled={
                    busy ||
                    readOnly ||
                    !insightIds.length ||
                    detail.state !== "ready" ||
                    !r.enabled ||
                    !r.confirmed
                  }
                  onClick={() =>
                    call("match", {
                      id: id(source),
                      repositoryId: id(r),
                      insightIds,
                      maxCredits: 10,
                    })
                  }
                >
                  Match {r.fullName}, maximum 10 credits
                </button>
              ))}
              {!repos.length && !detail.matches?.length && (
                <p>
                  No selected repository yet. Your source can remain useful as a
                  reference.
                </p>
              )}
            </fieldset>
          </section>
        </section>
        <section className="post-settings-group" aria-label="Processing and retention">
          <h3>Processing and retention</h3>
          <div className="panel" id="post-processing-options" tabIndex={-1}>

            {detail.localAnalysisReceipt && (
              <p>
                GPT-6.1 Sol · Medium · Your Codex subscription · 0 app credits.{" "}
                {detail.localAnalysisReceipt.frames} sampled frames; video
                coverage is sampled.
              </p>
            )}
            {!detail.localAnalysisReceipt && detail.processingReceipt && (
              <details>
                <summary>
                  Cloud · {detail.processingReceipt.chargedCredits} credits ·{" "}
                  {Math.round(
                    (detail.processingReceipt.completedAt -
                      detail.processingReceipt.startedAt) /
                      1000,
                  )}
                  s
                </summary>
                <p>
                  Model: {detail.processingReceipt.model}. Funded by your
                  VibeScroll allowance.
                </p>
                <p>
                  Inference estimate:{" "}
                  {new Intl.NumberFormat("en", {
                    style: "currency",
                    currency: "EUR",
                    minimumFractionDigits: 4,
                    maximumFractionDigits: 4,
                  }).format(detail.processingReceipt.inferenceMicros / 1000000)}
                  . This includes a conservative currency and tax provision; it is
                  not a provider invoice. Cloud preparation used{" "}
                  {detail.processingReceipt.computeCredits} processing credits.
                </p>
                <p>
                  {detail.processingReceipt.inputTokens.toLocaleString()} input
                  tokens ·{" "}
                  {detail.processingReceipt.outputTokens.toLocaleString()} output
                  tokens, including thinking.
                </p>
                {detail.processingReceipt.reusedMedia && (
                  <p>Previously prepared speech and frames were reused.</p>
                )}
              </details>
            )}
            {isCloudObservedMedia(detail.orderedMedia?.post) && (
              <section className="panel">
                <h3>Private host-reported media observations</h3>
                <p>
                  Partial sampled video evidence reported by the connected host.
                  Retained screenshots can be opened through their citations.
                  Source acquisition, model settings and raw-media deletion remain
                  host-reported.
                </p>
                <p>
                  App result retained until{" "}
                  {new Date(
                    detail.orderedMedia.post.retainUntil,
                  ).toLocaleString()}
                  .
                </p>
                {detail.orderedMedia.post.caption && (
                  <p>{detail.orderedMedia.post.caption}</p>
                )}
              </section>
            )}

            {detail.speechProvenance && (
              <details>
                <summary>Transcription details</summary>
                <p>
                  {detail.speechProvenance.model} ·{" "}
                  {detail.speechProvenance.language || "Language uncertain"} ·
                  approximate timestamps
                </p>
                {detail.speechProvenance.uncertainty && (
                  <p>{detail.speechProvenance.uncertainty}</p>
                )}
              </details>
            )}
            {detail.workCloudPrivateLibraryRequired && !readOnly && (
              <section className="card">
                <h3>Work Cloud needs your private library</h3>
                <p>
                  This older workspace still uses team access. Review whether it
                  can become your private library while keeping these posts and
                  links in place.
                </p>
                <Link prefetch={false} href={`/app/${org}/settings#private-library`}>
                  Review private-library setup
                </Link>
              </section>
            )}
            {(detail.workCloudTextEnabled || detail.workCloudMediaEnabled) &&
              !detail.publicImportId &&
              ((detail.workCloudTextEnabled &&
                (detail.kind === "text" || detail.currentRevisionId)) ||
                (detail.workCloudMediaEnabled &&
                  detail.kind === "url" &&
                  !detail.currentRevisionId)) &&
              !["ready", "processing"].includes(detail.state) &&
              (detail.state !== "queued" || detail.workCloudRetryEligible) && (
                <>
                  {detail.kind === "url" && detail.workCloudLinkSetup && (
                    <section className="panel">
                      <h3>My own Cloud Work</h3>
                      <p>
                        {detail.workCloudLinkSetup?.chatLinksEnabled
                          ? "New supported links sent to VibeScroll in ChatGPT or added with Cloud selected use your saved Cloud defaults. No per-post app review is needed."
                          : "Complete automatic app and ChatGPT link setup once in Connections. After setup, supported links use your own Cloud Work without per-post review."}
                      </p>
                      {detail.workCloudLinkSetup?.monitorReady &&
                      (detail.workCloudRetryEligible ||
                        (detail.generation === 0 &&
                          !detail.personalAnalysis &&
                          !detail.workCloudSaveIntent)) ? (
                        <button
                          className="primary"
                          disabled={readOnly || detailLoading || busy || cloudRetrying || Boolean(cloudRequestError)}
                          onClick={async () => {
                            setCloudRequestError("");
                            try {
                              await strictCall(
                                detail.workCloudRetryEligible
                                  ? "retrySavedWorkCloud"
                                  : "analyzeSavedWorkCloud",
                                detail.workCloudRetryEligible
                                  ? {
                                      sourceId,
                                      generation: detail.generation,
                                      revision: detail.updatedAt,
                                      key: crypto.randomUUID(),
                                    }
                                  : { sourceId },
                              );
                              onRefresh?.();
                            } catch {
                              setCloudRequestError(
                                "The Cloud request was not confirmed. Check setup and the existing post before trying again.",
                              );
                            }
                          }}
                        >
                          {detail.workCloudRetryEligible
                            ? detail.workCloudLinkSetup.serverPrepared
                              ? "Retry with subscription (up to 1 credit)"
                              : "Retry using Cloud defaults"
                            : "Analyze using Cloud defaults"}
                        </button>
                      ) : (
                        <Link prefetch={false} href={`/app/${org}/connections`}>
                          Complete or resume Cloud setup
                        </Link>
                      )}
                    </section>
                  )}
                  {!detail.workCloudLinkSetup && (
                    <details
                      className="panel"
                      onToggle={(event) =>
                        setManualCloudOpen(event.currentTarget.open)
                      }
                    >
                      <summary>Advanced: manual Cloud handoff</summary>
                      <p>
                        Use this only for a deliberate diagnostic. Normal
                        automatic links do not need this review.
                      </p>
                      {manualCloudOpen && (
                        <WorkCloudText
                          sourceId={id(detail)}
                          organizationId={org}
                          generation={detail.generation}

                          revision={detail.updatedAt}
                          media={
                            detail.kind === "url" && !detail.currentRevisionId
                          }

                          retentionUntil={detail.sourceRetentionUntil}
                          call={strictCall}
                          disabled={readOnly || detailLoading}
                        />
                      )}
                    </details>
                  )}
                </>
              )}

            {!demo &&
              !readOnly &&
              !detailLoading &&
              detail.state === "queued" &&
              source.state === "queued" &&
              id(detail) === sourceId &&
              detail.generation === source.generation &&
              detail.updatedAt === source.updatedAt &&
              detail.organizationId === org &&
              detail.workCloudHandoff &&
              source.workCloudHandoff !== null &&
              (source.workCloudHandoff === undefined ||
                workCloudHandoffKey(source.workCloudHandoff) ===
                  workCloudHandoffKey(detail.workCloudHandoff)) &&
              (detail.workCloudHandoff.media
                ? source.workCloudMediaEnabled !== false
                : source.workCloudTextEnabled !== false) &&
              (detail.workCloudHandoff.media
                ? detail.workCloudMediaEnabled
                : detail.workCloudTextEnabled) && (
                <PersistedWorkCloudHandoff
                  receipt={detail.workCloudHandoff}
                  sourceId={sourceId}
                  organizationId={org}
                  generation={detail.generation}
                  revision={detail.updatedAt}
                />
              )}
            {detail.personalAnalysis?.executor === "work_cloud" && (
              <section className="panel">
                <h3>Private Work Cloud request</h3>

                <p>
                  State: {detail.personalAnalysis.state}. Funding: your own
                  subscription; API allowance 0 USD.
                </p>

                <p>
                  Host execution, model settings, subscription usage and raw-media
                  retention are unverified. The task ID is a client correlation
                  UUID, not host attestation.
                </p>

                {["queued", "running"].includes(
                  detail.personalAnalysis.state,
                ) && (
                  <button
                    className="secondary"
                    disabled={readOnly || detailLoading || busy}
                    onClick={() =>
                      call("cancelPersonalAnalysis", { id: id(detail) })
                    }
                  >
                    Revoke app access to this request
                  </button>
                )}

                <p>
                  Stop the host task separately. Revocation does not confirm host
                  cancellation or restore allowance. No alternate provider starts
                  automatically.
                </p>
              </section>
            )}

            {personalEnabled &&
              detail.personalAnalysis?.executor !== "work_cloud" && (
                <PersonalSourceAnalysis
                  key={`${id(detail)}:${detail.generation}:${detail.currentRevisionId ?? "legacy"}`}

                  source={detail}

                  devices={devices}

                  linkAnalysisEnabled={linkAnalysisEnabled}

                  call={call}
                />
              )}

            {detail.error && <p role="alert">{detail.error}</p>}
            {cloudEnabled && detail.state !== "ready" && (
              <button
                className="primary"
                disabled={busy || ["queued", "processing"].includes(detail.state)}
                onClick={() =>
                  call("process", { id: id(source), maxCredits: 10 })
                }
              >
                Analyze in cloud, up to 10 credits
              </button>
            )}
            <button
              className="secondary"
              onClick={() => {
                if (
                  confirm(
                    "Delete this source and its private evidence? Existing GitHub PRs remain on GitHub.",
                  )
                )
                  call("deleteSource", { id: id(source) });
              }}
            >
              Delete source
            </button>
            <p>
              Benefit remains unmeasured. A merged PR does not prove the idea
              worked.
            </p>
          </div>
        </section>
        {!demo &&
          !detailLoading &&
          canSuggestCategories &&
          !(detail.publicImportId && !detail.sharedCloud) && (
            <details
              className="panel"
              onToggle={(event) => {
                if (event.currentTarget.open) setPublicationMounted(true);
              }}
            >
              <summary>Advanced privacy and publication</summary>
              {publicationMounted && (
                <PublicKnowledgePanel
                  organizationId={org}
                  source={detail}
                  call={strictCall}
                  readOnly={readOnly}
                  enabled
                />
              )}
            </details>
          )}
      </SettingsPanel>
    </div>
  );
  return (
    <>
      {viewFrame && (
        <EvidenceViewer
          key={viewFrame}
          frames={
            savedFrames.some((f: any) => f.id === viewFrame)
              ? savedFrames
              : [
                  {
                    id: viewFrame,
                    startMs:
                      insights
                        .flatMap((i: any) => i.evidence ?? [])
                        .find((e: any) => e.id === viewFrame)?.startMs ?? 0,
                  },
                ]
          }
          initialId={viewFrame}
          untimed={untimedImages}
          onClose={() => setViewFrame(undefined)}
        />
      )}
      <PostInsightReader
        sourceAction={null}
        sourcePreview={
          <div
            className="panel source-origin"
            data-ordered-media={showCarousel}
            data-has-thumbnail={demo || showCarousel || postThumbnailCandidates(detail).length > 0}
          >
            <div className="source-origin-identity">
              {detail.linkPreview?.authorName && (
                detail.creator?.generation === detail.generation && detail.creator?.key
                  ? <Link href={`/app/${org}/creators/${encodeURIComponent(detail.creator.key)}`}>
                      {detail.linkPreview.authorName}
                    </Link>
                  : <span>{detail.linkPreview.authorName}</span>
              )}
              {detail.url && (
                <PostOriginals urls={detail.originalLinks ?? [detail.url]} />
              )}
            </div>
            {showCarousel
              ? <PostMediaCarousel key={id(detail)} slides={orderedSlides} original={detail.url} />
              : <SourceThumbnail source={detail} demo={demo} priority />}
            <div className="source-origin-copy">
              {detail.state === "ready" && !demo && (
                <PostEngagement
                  likes={reaction.displayedLikes}
                  requests={engagement?.shares}
                  liked={reaction.displayedLiked}
                  animation={reaction.likeAnimation}
                  onLike={engagement && !readOnly ? () => void reaction.like() : undefined}
                  notice={reaction.likeError}
                  hideUnavailable
                  action={canCompose && !readOnly && canSuggestCategories ? <span ref={setQuickApplyHost} /> : undefined}
                />
              )}
              {!!displayedCategories?.length && (
                <ul
                  className="source-reader-categories"
                  aria-label="Categories"
                >
                  {displayedCategories.slice(0, 6).map((name: string, index: number) => (
                    <li key={name}>{displayedCategoryKeys[index] ? (
                      <Link
                        prefetch={false}
                        href={`${demo ? "/demo?view=posts&" : `/app/${org}/posts?`}category=${encodeURIComponent(displayedCategoryKeys[index])}`}
                      >
                        {name}
                      </Link>
                    ) : name}</li>
                  ))}
                </ul>
              )}
              {detail.summary && <p className="post-overview">{summary}</p>}
            </div>
          </div>
        }
      >
        {!demo && !detailLoading && (
          <SourceProgressPanel
            source={progressSource}
            now={Math.max(retentionTime, Date.now())}
            organizationId={org}
            onReviewAnalysis={() => openPostSettings("post-processing-options")}
            alternative={
              !readOnly && !cloudRetrying && !cloudRequestError &&
              detail.kind === "url" &&
              detail.personalAnalysis?.state === "failed" && detail.state === "failed" &&
              !["queued", "running", "unknown"].includes(detail.pendingAnalysisAttemptState)
                ? <button className="secondary" type="button" onClick={() => openPostSettings("post-managed-analysis")}>
                    Review VibeScroll credit estimate
                  </button>
                : undefined
            }
          />
        )}
        {cloudRetrying && <output>Retrying the ChatGPT request…</output>}
        {!cloudRetrying && cloudRequestError && (
          <div className="post-list-error" role="alert">
            <p>{cloudRequestError}</p>
            <Button busy={busy || cloudRefreshing} onClick={() => void refreshCloudStatus()}>Refresh post status</Button>
          </div>
        )}
        {!demo && !detailLoading && (
          <>
            <SourceAcquisitionPanel
              source={detail}
              call={strictCall}
              readOnly={readOnly}
              onAnalyze={() => openPostSettings("post-processing-options")}
            />
            {detail.publicImportId && !detail.sharedCloud ? (
              <SavedPublicSource
                sourceId={sourceId}
                call={strictCall}
                readOnly={readOnly}
                enabled
              />
            ) : null}
          </>
        )}
        {detail.assistantIntake && (
          <AssistantIntakeStatus
            key={`${sourceId}:${detail.state}`}
            sourceId={sourceId}
            demo={demo}
            call={call}
          />
        )}
        {detail.error &&
            !sourceProgress(
              progressSource,
              Math.max(retentionTime, Date.now()),
            ) && (
              <ErrorState
                title="Analysis needs attention"
                detail="The analysis could not finish. Your post is saved. Review the processing options to continue."
                action={
                  <a
                    href="#post-processing-options"
                    onClick={(event) => {
                      event.preventDefault();
                      openPostSettings("post-processing-options");
                    }}
                  >
                    Review analysis options
                  </a>
                }
              />
            )}
        <section className="post-insights" id="post-insights">
          <h2>Insights</h2>
          {detailLoading && (
            <output aria-live="polite">
              <Loader2 className="spinner" size={16} aria-hidden="true" />{" "}
              Loading source details…
            </output>
          )}
          {!detailLoading && insights.length > 0 && (
            <PostInsightStrip
              desktopList
              insights={insights.map((i: any) => ({
                id: i.id,
                title: i.title,
                claim: i.claim,
                ...feedInsightEvidence(detail, i.evidence, retentionTime),
                frame: (() => {
                  const frame = i.evidence?.find(
                    (e: any) =>
                      e.kind === "frame" &&
                      savedFrames.some((saved: any) => saved.id === e.id),
                  );
                  return frame
                    ? { id: frame.id, timeMs: frame.startMs }
                    : undefined;
                })(),
              }))}
              selected={
                expandedInsight === null
                  ? undefined
                  : insights[expandedInsight]?.id
              }
              onSelect={(selectedId) => {
                const index = insights.findIndex(
                  (item: any) => item.id === selectedId,
                );
                const i = insights[index];
                if (index < 0) return;
                setExpandedInsight(expandedInsight === index ? null : index);
                if (index !== expandedInsight && !demo)
                  for (const e of i.evidence ?? [])
                    journey?.citation(
                      `${sourceId}:${detail.generation}:${detail.updatedAt}:${i.id}:${e.id}`,
                      e.kind,
                      detail.coverage,
                    );
              }}
              renderFrame={(frameId) => (
                <PostThumbnail
                  candidates={[frameId]}
                  kind="upload"
                  demo={demo}
                />
              )}
              evidence={(selected) => {
                const i = insights.find((item: any) => item.id === selected.id);
                if (!i) return null;
                return (
                  <section className="insight-evidence">
                    <ul className="evidence-links">
                      {i.evidence?.map((e: any) => (
                        <li key={e.id}>
                          {e.kind === "frame" && !demo && (
                            <button
                              type="button"
                              className="evidence-link"
                              onClick={(event) => {
                                event.currentTarget.focus({
                                  preventScroll: true,
                                });
                                setViewFrame(e.id);
                              }}
                            >
                              {untimedImages
                                ? imageLabel(e.id)
                                : `Frame · ${(e.startMs / 1000).toFixed(1)}s`}
                            </button>
                          )}
                          {e.kind === "transcript" && (
                            <a
                              href="#source-transcript"
                              onClick={(event) => {
                                event.preventDefault();
                                revealPostEvidence("source-transcript");
                              }}
                            >
                              Transcript ·{" "}
                              {e.startMs === null
                                ? "supplied text"
                                : `${(e.startMs / 1000).toFixed(1)}s`}
                            </a>
                          )}
                          {e.kind === "caption" &&
                            (detail.preparedService?.post?.text || detail.acquisition?.description) && (
                              <a
                                href="#source-caption"
                                onClick={(event) => {
                                  event.preventDefault();
                                  revealPostEvidence("source-caption");
                                }}
                              >
                                Post caption
                              </a>
                            )}
                          {[
                            "github_file",
                            "reddit_post",
                            "reddit_comment",
                            "supplied_text",
                          ].includes(e.kind) && (
                            <span>
                              {label(e.kind)} · see cited excerpt below
                            </span>
                          )}
                          {![
                            "github_file",
                            "reddit_post",
                            "reddit_comment",
                            "supplied_text",
                          ].includes(e.kind) &&
                            e.kind !== "caption" &&
                            e.kind !== "transcript" &&
                            (e.kind !== "frame" || demo) && (
                              <span>
                                {label(e.kind)} ·{" "}
                                {e.startMs === null
                                  ? "Supplied text"
                                  : `${(e.startMs / 1000).toFixed(1)}s`}
                              </span>
                            )}
                        </li>
                      ))}
                    </ul>
                    {detail.orderedMedia &&
                      !isCloudObservedMedia(detail.orderedMedia.post) && (
                        <ul>
                          {i.evidence.map((ref: any) => {
                            const citation = socialCitation(
                              ref,
                              detail.orderedMedia.evidence,
                            );

                            const record = detail.orderedMedia.evidence.find(
                              (e: any) =>
                                e.id === ref.id && e.kind === ref.kind,
                            );

                            return (
                              <li key={ref.id}>
                                <p>
                                  Observed video - {ref.kind} -{" "}
                                  {ref.startMs === null
                                    ? "untimed"
                                    : `${(ref.startMs / 1000).toFixed(1)}s`}{" "}
                                  - {citation.basis}
                                </p>
                                <p>{record?.text}</p>
                                {citation.uncertainty && (
                                  <p>{citation.uncertainty}</p>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    {detail.sharedCloud && (
                      <ul>
                        {i.evidence.map((ref: any) => {
                          const observation =
                            detail.sharedCloud.observations.find(
                              (entry: any) => entry.id === ref.id,
                            );
                          return (
                            <li key={ref.id}>
                              <blockquote>
                                {observation?.text ??
                                  "Observation unavailable."}
                              </blockquote>
                              <p className="fine">
                                {observation?.basis}
                                {observation?.uncertainty
                                  ? `. ${observation.uncertainty}`
                                  : ""}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {detail.evidenceRegistry && (
                      <TypedSourceEvidence
                        evidenceRegistry={detail.evidenceRegistry.filter(
                          (record: any) =>
                            i.evidence?.some((e: any) => e.id === record.id),
                        )}
                        sourceRevision={detail.sourceRevision}
                      />
                    )}
                  </section>
                );
              }}
            />
          )}
          {!detailLoading && !insights.length && !detail.error && (
            <p className="post-empty-insights">
              {["processing", "queued"].includes(detail.state)
                ? "Insights will appear here as soon as analysis finishes."
                : "Insights appear here after a post is analyzed."}
            </p>
          )}
        </section>
        <div className="post-reader-actions">
          {!!insights.length && <section className="post-project-choices" id="source-analysis-actions">
            <h2>Apply to a project</h2>
            {canCompose ? (
              <ProjectProposalComposer
                key={`${sourceId}:${detail.analysisVersion.id}`}
                organizationId={org}
                sourceId={sourceId}
                analysisVersionId={detail.analysisVersion.id}
                insight={{
                  id: insights[0].id,
                  title: insights[0].title || insights[0].claim,
                  claim: insights[0].claim,
                }}
                insights={detail.analysis.insights}
                sourceTitle={postDisplayTitle(detail)}
                projects={eligibleProjects}
                compactProjects={eligibleProjects}
                existingProposals={sourceProposals}
                suggestions={
                  projectSuggestions?.versionId === detail.analysisVersion.id
                    ? projectSuggestions.items
                    : []
                }
                aiFirst={!demo}
                localPreview={localPreview}
                quickActionHost={quickApplyHost}
                applyRef={applyRef}
                disabled={readOnly || !canSuggestCategories || demo}
                call={strictCall}
                onSaved={onRefresh}
              />
            ) : <Link prefetch={false} href={`/app/${org}/projects`}>
              {repos.length ? "Manage projects" : "Connect a project"}
            </Link>}
          </section>}
          {!!detail.proposals?.length && (!canCompose || demo) && <section className="post-project-choices">
            <h2>Proposals</h2>
            {detail.proposals.map((proposal: any) => (
                <Link
                  key={id(proposal)}
                  className="project-choice-row"
                  href={
                    demo
                      ? `/demo?proposal=${id(proposal)}`
                      : `/app/${org}/proposals/${id(proposal)}`
                  }
                >
                  <span>{proposal.title}</span>
                </Link>
              ))}
          </section>}
          <details className="post-reader-evidence" id="post-settings-evidence" tabIndex={-1}>
            <summary>Source evidence</summary>
            <details
              id="source-transcript"
              ref={transcript}
              tabIndex={-1}
              open={transcriptOpen}
              onToggle={(event) => setTranscriptOpen(event.currentTarget.open)}
            >
              <summary>
                {detail.kind === "text"
                  ? "Original supplied text and corrections"
                  : "Original transcript and corrections"}
              </summary>
              {cloudSpeechSegments ? (
                cloudSpeechSegments.length ? (
                  cloudSpeechSegments.map((segment: any) => (
                    <div key={segment.id}>
                      <p className="fine">
                        Original transcript segment:{" "}
                        {(segment.startMs / 1000).toFixed(1)}–
                        {(segment.endMs / 1000).toFixed(1)} seconds.
                      </p>
                      <p style={{ whiteSpace: "pre-wrap" }}>{segment.text}</p>
                    </div>
                  ))
                ) : (
                  <p>Original transcript is unavailable.</p>
                )
              ) : (
                <>
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {detail.originalText ??
                      detail.text ??
                      (detail.kind === "text"
                        ? "Original supplied text is unavailable."
                        : "Original transcript is unavailable.")}
                  </p>
                  {detail.originalText && (
                    <p>Current user correction: {detail.text}</p>
                  )}
                </>
              )}
              {!cloudSpeechSegments &&
                (detail.originalMediaEvidence ?? detail.mediaEvidence)
                  ?.filter((e: any) => e.kind === "transcript")
                  .map((e: any) => (
                    <p key={e.id} className="fine">
                      Original transcript segment: {(e.startMs / 1000).toFixed(1)}–
                      {(e.endMs / 1000).toFixed(1)} seconds.
                    </p>
                  ))}
              {detail.analysis?.correctedText && (
                <p>Confirmed correction: {detail.analysis.correctedText}</p>
              )}
            </details>
            {(detail.preparedService?.post?.text ||
              detail.acquisition?.description) && (
              <details id="source-caption" className="panel" tabIndex={-1}>
                <summary>Post caption</summary>
                <p style={{ whiteSpace: "pre-wrap" }}>
                  {detail.preparedService?.post?.text ??
                    detail.acquisition.description}
                </p>
              </details>
            )}
            {!demo && savedFrames.length > 0 && (
              <section
                className="panel"
                aria-label={
                  detail.preparedService?.post
                    ? "Attachment evidence"
                    : untimedImages
                      ? "Image evidence"
                      : "Video evidence"
                }
              >
                <h2>
                  {detail.preparedService?.post
                    ? "Attachment evidence"
                    : untimedImages
                      ? "Image evidence"
                      : "Video evidence"}
                </h2>
                <div className="evidence-grid">
                  {visibleFrames.map((frame: any) => (
                    <figure key={frame.id}>
                      <button
                        type="button"
                        className="evidence-image-button"
                        onClick={(event) => {
                          event.currentTarget.focus({ preventScroll: true });
                          setViewFrame(frame.id);
                        }}
                      >
                        <Image
                          src={`/api/evidence/${encodeURIComponent(frame.id)}?inline=true`}
                          alt={`Private source evidence: ${frameLabel(frame)}`}
                          width={960}
                          height={540}
                          unoptimized
                          loading="lazy"
                          decoding="async"
                        />
                      </button>
                      <figcaption>{frameLabel(frame)}</figcaption>
                    </figure>
                  ))}
                </div>
                {savedFrames.length > visibleFrames.length || allFrames ? (
                  <Button onClick={() => setAllFrames(!allFrames)}>
                    {allFrames
                      ? `Show fewer ${untimedImages ? "images" : "frames"}`
                      : `View all ${savedFrames.length} ${untimedImages ? "images" : "frames"}`}
                  </Button>
                ) : null}
                <p className="fine">
                  {untimedImages
                    ? "Images support the analysis. Open one to inspect the evidence."
                    : "Selected frames support the analysis. Sampling can miss short scenes."}
                </p>
              </section>
            )}
          </details>
          {!demo && !detailLoading && detail.evidenceRegistry && (
            <section className="panel">
              <h2>Acquired source evidence</h2>
              <p>
                Inspect this retained revision before approving analysis. Retrieval
                and analysis are separate actions.
              </p>
              <TypedSourceEvidence
                evidenceRegistry={detail.evidenceRegistry}
                sourceRevision={detail.sourceRevision}
              />
              <a
                href="/help/first-useful-insight"
                target="_blank"
                rel="noopener noreferrer"
              >
                Evidence and coverage help
              </a>
            </section>
          )}
          {postTools}
        </div>
      </PostInsightReader>
    </>
  );
}
function PersonalSourceAnalysis({
  source,
  devices,
  call,
  linkAnalysisEnabled,
}: any) {
  const [deviceId, setDeviceId] = useState(""),
    [model, setModel] = useState(""),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false);
  const eligible = devices.filter(
    (d: any) =>
      d.personalOwned &&
      d.state === "paired" &&
      d.personalOnline &&
      d.personalModels?.length,
  );
  const device = eligible.find((d: any) => id(d) === deviceId);
  const typedSource = Boolean(source.currentRevisionId);
  const typedRequired =
    typedSource ||
    ["github_repository", "reddit_thread"].includes(source.sourceType);
  const textSource = source.kind === "text" || typedSource;
  const running = ["preparing", "queued", "running"].includes(
    source.personalAnalysis?.state,
  );
  return (
    <section aria-label="Personal ChatGPT analysis" className="panel">
      <h3>Use your ChatGPT plan</h3>
      {running && (
        <ol
          className="processing-steps"
          aria-label="Analysis progress"
          aria-live="polite"
        >
          {(!textSource
            ? [
                "Preparing media",
                "Transcribing audio",
                "Analyzing frames and saving insights",
              ]
            : ["Analyzing text and saving insights"]
          ).map((step, index) => {
            const active = textSource
              ? 0
              : source.personalAnalysis.state === "preparing"
                ? 0
                : source.personalAnalysis.stage === "transcribing"
                  ? 1
                  : 2;
            return (
              <li
                key={step}
                className={
                  index === active
                    ? "current"
                    : index < active
                      ? "complete"
                      : ""
                }
              >
                {index < active ? (
                  <Check size={16} aria-hidden="true" />
                ) : index === active ? (
                  <Loader2 size={16} className="spinner" aria-hidden="true" />
                ) : (
                  <span className="step-dot" />
                )}
                {step}
              </li>
            );
          })}
        </ol>
      )}
      {source.personalAnalysis && (
        <p>
          Personal analysis: {label(source.personalAnalysis.state)} ·{" "}
          {source.personalAnalysis.model} · {source.personalAnalysis.effort}{" "}
          reasoning.{" "}
          {source.personalAnalysis.inputTokens === undefined
            ? "Plan usage is not yet reported."
            : `${source.personalAnalysis.inputTokens} input and ${source.personalAnalysis.outputTokens} output tokens reported.`}
        </p>
      )}
      {running ? (
        <Button
          busy={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await call("cancelPersonalAnalysis", { id: id(source) });
            } finally {
              setBusy(false);
            }
          }}
        >
          Cancel personal analysis
        </Button>
      ) : typedRequired && !typedSource ? (
        <p>
          Review and acquire the current permitted source evidence above before
          approving analysis.
        </p>
      ) : !(
          textSource ||
          source.kind === "upload" ||
          (source.kind === "url" && linkAnalysisEnabled)
        ) ? (
        <p>
          Automatic analysis is unavailable for this link.
        </p>
      ) : (
        source.state !== "ready" && (
          <>
            <p>
              {!textSource
                ? "Your laptop transcribes audio locally, then sends sampled frames and the transcript to your ChatGPT account. Media preparation reserves up to 10 compute credits."
                : typedSource
                  ? "Your laptop sends only the reviewed file or discussion excerpts to your ChatGPT account. This source uses text citations and no media preparation credits."
                  : "Your laptop sends this text to your ChatGPT account."}{" "}
              No VibeScroll inference credits or paid AI fallback. Your ChatGPT
              limits apply.
            </p>
            {!eligible.length ? (
              <p>
                Start the personal runner on your paired laptop to see its
                available models.
              </p>
            ) : (
              <>
                <label>
                  Computer
                  <ChoiceSelect
                    value={deviceId}
                    onValueChange={(value) => {
                      setDeviceId(value);
                      setModel("");
                      setConsent(false);
                    }}
                  >
                    <option value="">Choose your computer</option>
                    {eligible.map((d: any) => (
                      <option key={id(d)} value={id(d)}>
                        {d.name}
                      </option>
                    ))}
                  </ChoiceSelect>
                </label>
                <label>
                  Account model
                  <ChoiceSelect
                    value={model}
                    onValueChange={(value) => {
                      setModel(value);
                      setConsent(false);
                    }}
                  >
                    <option value="">Choose an available model</option>
                    {device?.personalModels.map((m: any) => (
                      <option key={m.slug} value={m.slug}>
                        {m.displayName}
                      </option>
                    ))}
                  </ChoiceSelect>
                </label>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  Use my connected ChatGPT plan for this source with medium
                  reasoning.
                </label>
                <Button
                  primary
                  busy={busy}
                  disabled={
                    !consent ||
                    !device ||
                    !model ||
                    ["queued", "processing"].includes(source.state)
                  }
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await call("approvePersonalAnalysis", {
                        id: id(source),
                        generation: source.generation,
                        deviceId,
                        model,
                        effort: "medium",
                        useOwnPlan: true,
                        ...(!textSource ? { maxComputeCredits: 10 } : {}),
                      });
                      setConsent(false);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {!textSource
                    ? "Transcribe and analyze video"
                    : "Analyze with my plan"}
                </Button>
                <p className="fine">
                  Approval expires after 15 minutes if unclaimed.
                  Reauthentication may be required. There is no automatic model
                  or paid-provider fallback.
                </p>
              </>
            )}
          </>
        )
      )}
    </section>
  );
}
function ExecutionApproval({ proposal, call, routes, usage, busy }: any) {
  const available = availableProcessingCredits(usage?.pools ?? []);
  const [executor, setExecutor] = useState(
      routes?.execution?.localReady ? "local" : "cloud",
    ),
    [ceiling, setCeiling] = useState(() => Math.min(30, available)),
    [modelId, setModelId] = useState(""),
    [highRisk, setHighRisk] = useState(false);
  const estimate = cloudExecutionEstimate(
    ceiling,
    routes?.execution?.computeReservationCredits,
    routes?.execution?.creditsPerSecond,
  );
  const model = routes?.models.find((m: any) => m.id === modelId);
  const cloud = executor !== "local";
  const saved =
    proposal.review === "accepted" &&
    !!proposal.planHash &&
    !!proposal.plan?.files?.length;
  const ready = cloud
    ? routes?.execution?.cloudReady === true
    : routes?.execution?.localReady === true;
  const reason = !saved
    ? "Review and save a plan version to enable execution approval."
    : !ready
      ? cloud
        ? "Cloud execution is awaiting isolation and funding verification."
        : "Laptop coding is awaiting verified isolation. Your video analysis connection remains separate."
      : undefined;
  return (
    <section className="panel">
      <h2>Separate execution approval</h2>
      <p>Repository: {proposal.repo?.fullName ?? proposal.repositoryId ?? "Demo Planner"}</p>
      <p>
        Base commit: <code>{proposal.baseSha ?? "Synthetic base"}</code>
      </p>
      <p>
        Plan version: {proposal.version} · Hash:{" "}
        <code>{proposal.planHash ?? "Save a validated plan first"}</code>
      </p>
      <label htmlFor="executor-choice">
        Executor
        <ChoiceSelect
          id="executor-choice"
          value={executor}
          onValueChange={(value) => setExecutor(value)}
        >
          <option value="local" disabled={!routes?.execution?.localReady}>
            Paired laptop, own local Codex session
          </option>
          <option value="cloud" disabled={!routes?.execution?.cloudReady}>
            Metered cloud, managed API
          </option>
          <option
            value="customer"
            disabled={!routes?.execution?.cloudReady || !routes?.models.length}
          >
            Metered cloud, your OpenAI API credential
          </option>
        </ChoiceSelect>
      </label>
      {executor === "customer" && (
        <>
          <label>
            Reviewed model
            <ChoiceSelect
              value={modelId}
              onValueChange={(value) => setModelId(value)}
            >
              <option value="">Choose a verified model</option>
              {routes?.models.map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.id} · {m.version}
                </option>
              ))}
            </ChoiceSelect>
          </label>
          <p>
            Separate provider ceiling:{" "}
            {model
              ? `USD ${(model.maxProviderUsdCents / 100).toFixed(2)}`
              : "Choose a model"}
            . OpenAI bills your API account directly. Platform credits cover
            isolated compute; they do not pay this provider charge. One
            generation request, no automatic retry or fallback.
          </p>
        </>
      )}
      {cloud && (
        <label>
          Maximum platform credits
          <input
            type="number"
            min={1}
            max={10000}
            value={ceiling}
            onChange={(e) => setCeiling(Number(e.target.value))}
          />
        </label>
      )}
      <p>
        {cloud && estimate
          ? `Up to ${Math.floor(estimate.maximumSeconds / 60)}m ${estimate.maximumSeconds % 60}s within this ceiling, including up to ${estimate.computeCredits} compute credits. ${available} credits available.`
          : "Permitted files come from the reviewed plan."}{" "}
        Publication requires final patch review.
      </p>
      {cloud && (!estimate || ceiling > available) && (
        <output>
          Choose a ceiling your available credits can cover, including isolated
          compute and inference.
        </output>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={highRisk}
          onChange={(event) => setHighRisk(event.target.checked)}
        />
        I explicitly approve protected changes in this exact plan. Owner or
        administrator permission and final patch review are required.
      </label>
      {reason && <p>{reason}</p>}
      <Button
        primary
        busy={busy}
        disabled={
          !saved ||
          !ready ||
          (executor === "customer" && !model) ||
          (cloud && (!estimate || ceiling > available))
        }
        onClick={() =>
          call("approve", {
            id: id(proposal),
            version: proposal.version,
            planHash: proposal.planHash ?? "",
            baseSha: proposal.baseSha ?? "",
            executor: cloud ? "cloud" : "local",
            fundingRoute:
              executor === "local"
                ? "local_codex_subscription"
                : executor === "customer"
                  ? "customer_api_key"
                  : "managed_api",
            ...(executor === "customer"
              ? {
                  modelId: model.id,
                  maxProviderUsdCents: model.maxProviderUsdCents,
                }
              : {}),
            maxCredits: cloud ? ceiling : 0,
            allowedPaths: proposal.plan?.files.map((f: any) => f.path) ?? [],
            highRisk,
          })
        }
      >
        Approve exact scope and funding route
      </Button>
      <p className="fine">
        Missing isolation blocks execution. No automatic paid fallback.
      </p>
    </section>
  );
}
function RunCard({ run, title, repository, handoff, call, busy, readOnly }: any) {
  const pullRequest = run.prNumber ? `Pull request #${run.prNumber}` : "Pull request";
  const taskTitle =
    title ??
    (run.prUrl ? pullRequest : run.state === "canceled" ? "Canceled execution" : "Coding task");
  const status = run.reverted ? "reverted" : run.prState ?? run.state;
  const date = workDate(run.updatedAt ?? run.createdAt);
  const canCancel = !["completed", "canceled", "failed", "publishing"].includes(run.state);
  const checkFailed = /^Exit (?!0\b)\d+:/m.test(run.report ?? "");
  return (
    <article className="work-task">
      <header className="work-task-heading">
        <span className="work-record-icon"><GitPullRequest size={18} aria-hidden="true" /></span>
        <div className="work-record-body">
          <h2>{taskTitle}</h2>
          <div className="work-task-byline">
            {repository && <span>{repository}</span>}
            {date && <span>{date}</span>}
          </div>
        </div>
        <WorkStatus value={status} />
      </header>
      {run.error && <p className="notice">Task needs attention. Open execution details.</p>}
      {checkFailed && (
        <p className="notice">Some approved checks failed. Review the report before publishing.</p>
      )}
      <div className="work-task-actions">
      {(run.prUrl || run.reverted || canCancel) && (
        <div className="work-task-links">
          {run.prUrl && (
            <a className="work-inline-action" href={run.prUrl} target="_blank" rel="noopener noreferrer">
              Open pull request <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
          {run.reverted && (
            <a className="work-inline-action" href={run.reverted.url} target="_blank" rel="noopener noreferrer">
              View reversal <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
          {canCancel && (
            <button
              type="button"
              className="secondary"
              disabled={busy || readOnly}
              onClick={() => call("cancel", { id: id(run) })}
            >
              Cancel execution
            </button>
          )}
        </div>
      )}
      <details className="work-task-details" open={run.state === "awaiting_review" ? true : undefined}>
        <summary><ChevronDown size={16} aria-hidden="true" /> Execution details</summary>
        <div>
          {run.error && <p role="alert">{run.error}</p>}
          <p>
            {[
              run.executor && label(run.executor),
              run.fundingRoute && label(run.fundingRoute),
              typeof run.maxCredits === "number" && `Ceiling ${run.maxCredits} credits`,
            ].filter(Boolean).join(" · ") || "Execution details unavailable"}
          </p>
          {run.fundingRoute === "customer_api_key" && (
            <p>
              Customer API model: {run.customerModel?.id}. Provider ceiling USD{" "}
              {((run.maxProviderUsdCents ?? 0) / 100).toFixed(2)}.{" "}
              {!run.providerRequestState
                ? "No provider request was issued."
                : run.providerRequestState === "settled"
                  ? `Reported provider usage USD ${(run.providerUsdCents / 100).toFixed(2)}.`
                  : `Provider request: ${label(run.providerRequestState ?? "unissued")}. Unknown usage requires reconciliation.`}
            </p>
          )}
          <p>Benefit has not been measured.</p>
          <ProposalWorkObservations handoff={handoff} />
          {run.events?.length > 0 && (
            <ul>
              {run.events.map((event: string, index: number) => <li key={index}>{event}</li>)}
            </ul>
          )}
          {run.patch && (
            <details>
              <summary>Review patch and check report</summary>
              <pre>{run.patch}</pre>
              <p>{run.report}</p>
              {run.state === "awaiting_review" && (
                <>
                  <p className="fine">
                    The reviewed patch and title will be shared with the selected
                    GitHub repository. Detailed check output and source evidence stay private.
                  </p>
                  <button
                    type="button"
                    className="primary"
                    disabled={busy || readOnly}
                    onClick={async () => {
                      const hash = await crypto.subtle.digest(
                        "SHA-256",
                        new TextEncoder().encode(run.patch),
                      );
                      const patchDigest = Array.from(new Uint8Array(hash), (byte) =>
                        byte.toString(16).padStart(2, "0"),
                      ).join("");
                      call("publish", {
                        id: id(run),
                        generation: run.generation,
                        patchDigest,
                      });
                    }}
                  >
                    Approve this patch for a draft PR
                  </button>
                </>
              )}
            </details>
          )}
          {run.prUrl && (
            <>
              <p className="work-task-meta">
                {run.observedAt
                  ? `Last checked ${calendarDateTime.format(run.observedAt)} UTC`
                  : "GitHub status has not been checked."}
              </p>
              <button
                type="button"
                className="secondary"
                disabled={busy || readOnly}
                onClick={() => call("refreshPR", { id: id(run) })}
              >
                Refresh GitHub status
              </button>
              {["unverified", "search_limited"].includes(run.revertStatus) && !run.reverted && (
                <p className="fine">The reversal check is incomplete. The historical merge remains recorded.</p>
              )}
            </>
          )}
        </div>
      </details>
      </div>
    </article>
  );
}
