"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Camera,
  Clock,
  FileText,
  GitBranch,
  GitMerge,
  GitPullRequest,
  Globe,
  Link2,
  Loader2,
  Music2,
  SquarePlay,
  Video,
} from "lucide-react";
import { PostThumbnail } from "./post-thumbnail";
import { postTopicName } from "@/lib/home-feed";
import {
  extractPostExternalUrl,
  useWebsitePreview,
} from "../lib/use-website-preview";
import { postDisplayTitle } from "../../../packages/sources/display";
import { postThumbnailCandidates } from "../../../packages/sources/thumbnail";
import type { PostActivityTotals } from "../../../packages/proposals/activity";

const calendarDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});

type PlatformKind =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "x"
  | "github"
  | "web"
  | "text"
  | "video";

export function matchedExcerpt(excerpt: string, query: string): ReactNode {
  const words = [
    ...new Set(
      (query.match(/[\p{L}\p{N}]+/gu) ?? [])
        .map((word) => word.toLowerCase())
        .filter((word) => word.length >= 3),
    ),
  ].slice(0, 10);
  if (!words.length) return excerpt;
  const escaped = words.map((word) =>
    word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const parts = excerpt.split(new RegExp(`(${escaped.join("|")})`, "giu"));
  return parts.map((part, index) =>
    index % 2 ? <mark key={index}>{part}</mark> : part,
  );
}

function safeOriginalUrl(raw?: string | null): URL | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed;
    }
  } catch {
    // Ignore non-URL canonical identifiers like text:...
  }
  return null;
}

export function detectPostPlatform(post: {
  url?: string | null;
  canonical?: string | null;
  kind?: string;
}): { label: string; kind: PlatformKind; url: URL | null } | null {
  const url = safeOriginalUrl(post.url) ?? safeOriginalUrl(post.canonical);
  if (url) {
    const host = url.hostname.replace(/^(?:www|m|mobile)\./, "");
    if (host === "instagram.com") {
      return { label: "Instagram", kind: "instagram", url };
    }
    if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
      return { label: "TikTok", kind: "tiktok", url };
    }
    if (host === "youtube.com" || host === "youtu.be") {
      return { label: "YouTube", kind: "youtube", url };
    }
    if (host === "x.com" || host === "twitter.com") {
      return { label: "X", kind: "x", url };
    }
    if (host === "github.com") {
      return { label: "GitHub", kind: "github", url };
    }
    if (host === "linkedin.com") {
      return { label: "LinkedIn", kind: "web", url };
    }
    if (host === "reddit.com" || host === "old.reddit.com") {
      return { label: "Reddit", kind: "web", url };
    }
    if (host === "facebook.com" || host === "fb.watch") {
      return { label: "Facebook", kind: "web", url };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      return { label: "Vimeo", kind: "video", url };
    }
    return { label: host, kind: "web", url };
  }
  if (post.kind === "text") {
    return { label: "Text note", kind: "text", url: null };
  }
  if (post.kind === "upload") {
    return { label: "Video upload", kind: "video", url: null };
  }
  return null;
}

function PlatformIcon({ kind, size = 13 }: { kind: PlatformKind; size?: number }) {
  switch (kind) {
    case "instagram":
      return <Camera size={size} aria-hidden="true" />;
    case "tiktok":
      return <Music2 size={size} aria-hidden="true" />;
    case "youtube":
      return <SquarePlay size={size} aria-hidden="true" />;
    case "github":
      return <GitBranch size={size} aria-hidden="true" />;
    case "text":
      return <FileText size={size} aria-hidden="true" />;
    case "video":
      return <Video size={size} aria-hidden="true" />;
    case "x":
      return (
        <span className="library-post-platform-glyph" aria-hidden="true">
          𝕏
        </span>
      );
    default:
      return <Globe size={size} aria-hidden="true" />;
  }
}

function extractCategories(post: any): { key?: string; name: string }[] {
  const seen = new Set<string>();
  const items: { key?: string; name: string }[] = [];
  const keys: string[] = Array.isArray(post.categoryKeys)
    ? post.categoryKeys
    : [];
  const names: string[] = Array.isArray(post.categoryNames)
    ? post.categoryNames
    : [];

  const count = Math.max(keys.length, names.length);
  for (let index = 0; index < count; index++) {
    const key = keys[index];
    const name = names[index] || (key ? postTopicName(key) : "");
    if (!name) continue;
    const dedupeKey = (key || name).toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    items.push({ key, name });
  }

  if (!items.length && Array.isArray(post.tags)) {
    for (const tag of post.tags) {
      if (typeof tag !== "string" || !tag.trim()) continue;
      const dedupeKey = tag.trim().toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      items.push({ name: tag.trim() });
    }
  }

  return items;
}

export function LibraryPostRow({
  post,
  postId,
  organizationId,
  demo = false,
  search = "",
  activeCategory = "",
  preferUploadDate = false,
  activity,
  href,
  onOpen,
  onSearchCreator,
  onSelectCategory,
}: {
  post: any;
  postId: string;
  organizationId: string;
  demo?: boolean;
  search?: string;
  activeCategory?: string;
  preferUploadDate?: boolean;
  activity?: PostActivityTotals;
  href: string;
  onOpen: (post: any) => void;
  onSearchCreator: (creator: string) => void;
  onSelectCategory?: (categoryKey: string) => void;
}) {
  const creator: string | undefined =
    post.linkPreview?.authorName ?? post.authorName ?? undefined;
  const creatorKey =
    post.creator?.generation === post.generation
      ? post.creator?.key
      : undefined;
  const title: string = post.displayTitle ?? postDisplayTitle(post);
  const platform = detectPostPlatform(post);
  const categories = extractCategories(post);
  const visibleCategories = categories.slice(0, 3);
  const overflowCategoryCount = Math.max(0, categories.length - visibleCategories.length);

  const normalizedTitle = title.replace(/…$/, "");
  const rawSummary: string | undefined = post.searchMatch?.excerpt || post.summary;
  const summaryRepeatsTitle = rawSummary?.startsWith(normalizedTitle);
  const fallbackMainPoints = Array.isArray(post.mainPoints)
    ? post.mainPoints
        .filter(
          (point: unknown): point is string =>
            typeof point === "string" &&
            point.trim().length > 0 &&
            !point.startsWith(normalizedTitle),
        )
        .slice(0, 2)
        .join(" · ")
    : "";
  const summaryText =
    rawSummary && (search || !summaryRepeatsTitle)
      ? rawSummary
      : fallbackMainPoints || undefined;

  const mediaRef = useRef<HTMLDivElement>(null);
  const previewCandidates =
    post.state === "needs_upload" ? [] : postThumbnailCandidates(post);
  const externalPreviewUrl =
    previewCandidates.length === 0 ? extractPostExternalUrl(post) : null;
  const websitePreview = useWebsitePreview(externalPreviewUrl, {
    enabled: !demo && Boolean(externalPreviewUrl),
    observeRef: mediaRef,
  });
  const [websiteImageState, setWebsiteImageState] = useState<{
    url: string | null;
    loaded: boolean;
    failed: boolean;
  }>({ url: null, loaded: false, failed: false });
  const websiteImageUrl =
    websitePreview?.imageUrl &&
    !(
      websiteImageState.url === websitePreview.imageUrl &&
      websiteImageState.failed
    )
      ? websitePreview.imageUrl
      : null;
  const websiteImageLoaded =
    Boolean(websiteImageUrl) &&
    websiteImageState.url === websiteImageUrl &&
    websiteImageState.loaded;

  const isTextPost =
    post.kind === "text" ||
    (post.state === "ready" &&
      !previewCandidates.length &&
      Boolean(post.preparedService?.post?.text));
  const rawQuoteSource: string | undefined =
    post.preparedService?.post?.text ??
    post.orderedMedia?.post?.caption ??
    post.originalText ??
    (post.state === "ready" ? post.summary : undefined);
  const quoteExcerpt = rawQuoteSource
    ? rawQuoteSource
        .replace(/https?:\/\/\S+/giu, "")
        .replace(/\s+/gu, " ")
        .trim()
        .slice(0, 140)
    : "";
  const externalHostname = (() => {
    if (websitePreview?.hostname) return websitePreview.hostname;
    if (!externalPreviewUrl) return null;
    try {
      return new URL(externalPreviewUrl).hostname.replace(/^www\./, "");
    } catch {
      return null;
    }
  })();

  const preparation = ["queued", "processing"].includes(post.state);
  const statusInfo = demo
    ? null
    : preparation
      ? { label: "Analysis in progress", tone: "progress" as const }
      : post.state === "failed"
        ? { label: "Needs attention", tone: "error" as const }
        : post.state === "needs_upload"
          ? { label: "Source unavailable", tone: "error" as const }
          : ["saved", "uploaded"].includes(post.state)
            ? { label: "Saved for later", tone: "muted" as const }
            : null;

  const proposalCount = activity?.proposals ?? 0;
  const readyCount = activity?.ready ?? 0;
  const prsOpenCount = activity?.prsOpen ?? 0;
  const prsMergedCount = activity?.prsMerged ?? 0;

  const showUploadDate = Boolean(preferUploadDate && post.publishedAt);
  const displayedTimestamp = showUploadDate ? post.publishedAt : post.createdAt;
  const formattedDate = displayedTimestamp
    ? calendarDate.format(displayedTimestamp)
    : "";
  const dateTooltip = showUploadDate
    ? `Uploaded ${formattedDate}${post.createdAt ? ` · Added ${calendarDate.format(post.createdAt)}` : ""}`
    : formattedDate
      ? `Added ${formattedDate}`
      : undefined;

  const hasFooterMeta =
    visibleCategories.length > 0 ||
    prsMergedCount > 0 ||
    prsOpenCount > 0 ||
    proposalCount > 0 ||
    Boolean(statusInfo);

  return (
    <article className="library-post-row" data-post-id={postId}>
      <div className="library-post-media" ref={mediaRef} aria-hidden="true">
        {websiteImageUrl && previewCandidates.length === 0 ? (
          <div className="source-thumb source-thumb-ambient source-thumb-website">
            {/* oxlint-disable-next-line nextjs/no-img-element -- Proxied website OG image ambient backdrop. */}
            <img
              className={
                websiteImageLoaded ? "source-ambient ready" : "source-ambient"
              }
              src={websiteImageUrl}
              alt=""
              loading="lazy"
            />
            {/* oxlint-disable-next-line nextjs/no-img-element -- Proxied website OG preview image with runtime fallback. */}
            <img
              className={
                websiteImageLoaded ? "source-preview ready" : "source-preview"
              }
              src={websiteImageUrl}
              alt=""
              loading="lazy"
              onLoad={() =>
                setWebsiteImageState({
                  url: websiteImageUrl,
                  loaded: true,
                  failed: false,
                })
              }
              onError={() =>
                setWebsiteImageState({
                  url: websiteImageUrl,
                  loaded: false,
                  failed: true,
                })
              }
            />
          </div>
        ) : (
          <PostThumbnail
            candidates={previewCandidates}
            kind={post.kind}
            demo={demo}
            ambient
            fallbackWhileLoading={false}
            fallback={
              quoteExcerpt ? (
                <span className="library-post-quote-thumb">
                  <span className="library-post-quote-text">{quoteExcerpt}</span>
                  {externalHostname && (
                    <span className="library-post-quote-host">
                      <Globe size={10} aria-hidden="true" />
                      <span>{externalHostname}</span>
                    </span>
                  )}
                </span>
              ) : (
                <span className="library-post-no-preview">
                  {isTextPost ? (
                    <FileText size={20} strokeWidth={1.6} aria-hidden="true" />
                  ) : post.kind === "upload" ? (
                    <Video size={20} strokeWidth={1.6} aria-hidden="true" />
                  ) : platform ? (
                    <PlatformIcon kind={platform.kind} size={20} />
                  ) : (
                    <Link2 size={20} strokeWidth={1.6} aria-hidden="true" />
                  )}
                  {platform?.kind !== "x" && (
                    <span>
                      {isTextPost
                        ? "Text post"
                        : platform
                          ? platform.label
                          : "No preview"}
                    </span>
                  )}
                </span>
              )
            }
          />
        )}
      </div>

      <div className="library-post-copy">
        {(platform || creator || formattedDate) && (
          <div className="library-post-eyebrow">
            <div className="library-post-origin" data-has-creator={creator ? "true" : undefined}>
              {platform && (
                <span className="library-post-platform" title={platform.label}>
                  <PlatformIcon kind={platform.kind} size={13} />
                  <span className="library-post-platform-label">{platform.label}</span>
                </span>
              )}
              {platform && creator && (
                <span className="library-post-dot" aria-hidden="true">
                  ·
                </span>
              )}
              {creator && (
                <span className="library-post-creator">
                  {creatorKey && !demo ? (
                    <Link
                      href={`/app/${organizationId}/creators/${encodeURIComponent(creatorKey)}`}
                      prefetch={false}
                    >
                      {creator}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Search saved posts for ${creator}`}
                      onClick={() => onSearchCreator(creator)}
                    >
                      {creator}
                    </button>
                  )}
                </span>
              )}
            </div>

            <div className="library-post-eyebrow-actions">
              {formattedDate && displayedTimestamp && (
                <time
                  className="library-post-date"
                  dateTime={new Date(displayedTimestamp).toISOString()}
                  title={dateTooltip}
                >
                  {showUploadDate ? `Uploaded ${formattedDate}` : formattedDate}
                </time>
              )}
              {platform?.url && (
                <a
                  className="library-post-external"
                  href={platform.url.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open original on ${platform.label}`}
                  title={`Open original on ${platform.label}`}
                >
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}

        <h2>
          {demo ? (
            <button
              type="button"
              className="source-hitarea"
              onClick={() => onOpen(post)}
            >
              {matchedExcerpt(title, search)}
            </button>
          ) : (
            <Link
              href={href}
              prefetch={false}
              className="source-hitarea"
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                onOpen(post);
              }}
            >
              {matchedExcerpt(title, search)}
            </Link>
          )}
        </h2>

        {summaryText && (
          <p className="library-post-summary">
            {matchedExcerpt(summaryText, search)}
          </p>
        )}

        {hasFooterMeta && (
          <div className="library-post-meta">
            {visibleCategories.map((cat) =>
              cat.key && onSelectCategory ? (
                <button
                  key={cat.key}
                  type="button"
                  className="library-post-topic library-post-topic-button"
                  data-active={activeCategory === cat.key ? "true" : undefined}
                  aria-pressed={activeCategory === cat.key}
                  onClick={() =>
                    onSelectCategory(activeCategory === cat.key ? "" : cat.key!)
                  }
                >
                  {cat.name}
                </button>
              ) : (
                <span key={cat.name} className="library-post-topic">
                  {cat.name}
                </span>
              ),
            )}
            {overflowCategoryCount > 0 && (
              <span className="library-post-topic-more">
                +{overflowCategoryCount}
              </span>
            )}
            {prsMergedCount > 0 && (
              <span className="library-post-pr-merged">
                <GitMerge size={12} aria-hidden="true" />
                {prsMergedCount}{" "}
                {prsMergedCount === 1 ? "PR shipped" : "PRs shipped"}
              </span>
            )}
            {prsOpenCount > 0 && (
              <span className="library-post-pr-open">
                <GitPullRequest size={12} aria-hidden="true" />
                {prsOpenCount} {prsOpenCount === 1 ? "PR open" : "PRs open"}
              </span>
            )}
            {proposalCount > 0 && (
              <span className="library-post-proposals">
                {proposalCount}{" "}
                {proposalCount === 1 ? "proposal" : "proposals"}
                {readyCount > 0 && prsOpenCount === 0 && prsMergedCount === 0
                  ? ` · ${readyCount} ready`
                  : ""}
              </span>
            )}
            {statusInfo && (
              <span className="library-post-state" data-state={post.state}>
                {statusInfo.tone === "progress" ? (
                  <Loader2 size={12} className="spinner" aria-hidden="true" />
                ) : statusInfo.tone === "error" ? (
                  <AlertCircle size={12} aria-hidden="true" />
                ) : (
                  <Clock size={12} aria-hidden="true" />
                )}
                {statusInfo.label}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
