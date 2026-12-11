"use client";
import { useEffect, useState } from "react";
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import { useInterfaceMotion } from "./motion-preference";

export function PostsListPlaceholder() {
  return (
    <section className="posts-list-placeholder" aria-busy="true">
      <div className="posts-toolbar posts-toolbar-placeholder" aria-hidden="true">
        <div className="posts-search-row">
          <span className="posts-search-field" />
        </div>
        <div className="posts-filters-row">
          <div className="posts-filters-group">
            <span />
            <span />
            <span />
          </div>
          <div className="posts-sort-group">
            <span />
          </div>
        </div>
      </div>
      <LibrarySkeleton kind="posts" rows={5} />
    </section>
  );
}

export function LibrarySkeleton({
  kind = "insights",
  rows = 5,
}: {
  kind?: "topics" | "insights" | "proposals" | "posts" | "page";
  rows?: number;
}) {
  const motion = useInterfaceMotion();
  const [shimmer, setShimmer] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setShimmer(true), 180);
    return () => window.clearTimeout(timer);
  }, []);
  const animate = motion && shimmer;
  if (kind === "posts") return (
    <output className="library-skeleton library-posts-placeholder" aria-busy="true">
      <span className="sr-only">Loading posts</span>
      <SkeletonTheme baseColor="var(--carbon-skeleton)" highlightColor="var(--carbon-skeleton-highlight)" enableAnimation={animate} duration={1.6}>
        <span aria-hidden="true">
          {Array.from({ length: rows }, (_, index) => (
            <span className="library-post-row" key={index}>
              <span className="library-post-placeholder-media"><Skeleton height="100%" /></span>
              <span className="library-post-copy">
                <Skeleton width="30%" height=".75em" />
                <Skeleton width={index % 2 ? "84%" : "66%"} height="1.05em" />
                <Skeleton count={2} height=".75em" />
                <Skeleton width="35%" height=".65em" />
              </span>
            </span>
          ))}
        </span>
      </SkeletonTheme>
    </output>
  );
  return (
    <output
      className={`library-skeleton library-skeleton-${kind}`}
      aria-busy="true"
    >
      <span className="sr-only">
        {kind === "topics"
          ? "Loading topics"
          : kind === "proposals"
            ? "Checking proposals"
            : kind === "page"
                ? "Loading page"
                : "Loading insights"}
      </span>
      <SkeletonTheme
        baseColor="var(--carbon-skeleton)"
        highlightColor="var(--carbon-skeleton-highlight)"
        enableAnimation={animate}
        duration={1.6}
      >
        <span aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <span className="library-skeleton-row" key={i}>
              <Skeleton
                width={36}
                height={36}
                borderRadius={10}
              />
              <span>
                <Skeleton width="78%" />
                <Skeleton width="52%" height={11} />
              </span>
            </span>
          ))}
        </span>
      </SkeletonTheme>
    </output>
  );
}
