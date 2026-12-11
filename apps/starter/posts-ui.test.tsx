import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  LibraryPostRow,
  detectPostPlatform,
  matchedExcerpt,
} from "./components/library-post-row";
import { PostsToolbar } from "./components/posts-toolbar";
import { PostsListPlaceholder } from "./components/library-skeleton";

const noop = () => {};

describe("LibraryPostRow", () => {
  it("omits insight counts and renders platform, original link, interactive categories, and build activity", () => {
    const html = renderToStaticMarkup(
      <LibraryPostRow
        post={{
          _id: "src_1",
          kind: "url",
          state: "ready",
          generation: 2,
          url: "https://www.instagram.com/reel/abc123/",
          displayTitle: "Pricing page teardown for SaaS onboarding",
          summary: "Clear annual toggles and transparent limits raise conversion.",
          insightCount: 7,
          createdAt: Date.UTC(2026, 10, 13),
          linkPreview: { authorName: "DesignOps" },
          creator: { generation: 2, key: "ig:designops" },
          categoryKeys: ["pricing", "onboarding", "growth", "copywriting"],
          categoryNames: ["Pricing", "Onboarding", "Growth", "Copywriting"],
        }}
        postId="src_1"
        organizationId="org_1"
        activeCategory="pricing"
        activity={{ proposals: 2, ready: 1, prsOpen: 1, prsMerged: 1 }}
        href="/app/org_1/posts/src_1"
        onOpen={noop}
        onSearchCreator={noop}
        onSelectCategory={noop}
      />,
    );

    expect(html).not.toContain("7 insights");
    expect(html).not.toContain("library-post-insights");
    expect(html).toContain("Instagram");
    expect(html).toContain('aria-label="Open original on Instagram"');
    expect(html).toContain('href="https://www.instagram.com/reel/abc123/"');
    expect(html).toContain("DesignOps");
    expect(html).toContain('data-active="true"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Pricing");
    expect(html).toContain("Onboarding");
    expect(html).toContain("Growth");
    expect(html).toContain("+1");
    expect(html).toContain("1 PR shipped");
    expect(html).toContain("1 PR open");
    expect(html).toContain("2 proposals");
  });

  it("highlights matching search terms in both title and summary", () => {
    const html = renderToStaticMarkup(
      <LibraryPostRow
        post={{
          _id: "src_2",
          kind: "url",
          state: "ready",
          url: "https://x.com/builder/status/123",
          displayTitle: "Caching strategies for Next.js routes",
          summary: "Use explicit caching tags to avoid stale dashboards.",
          insightCount: 3,
          createdAt: Date.UTC(2026, 10, 10),
        }}
        postId="src_2"
        organizationId="org_1"
        search="caching"
        href="/app/org_1/posts/src_2"
        onOpen={noop}
        onSearchCreator={noop}
      />,
    );

    expect(html).toContain("<mark>Caching</mark> strategies");
    expect(html).toContain("explicit <mark>caching</mark> tags");
  });

  it("falls back to mainPoints when summary repeats title and shows upload date when requested", () => {
    const html = renderToStaticMarkup(
      <LibraryPostRow
        post={{
          _id: "src_3",
          kind: "url",
          state: "ready",
          url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          displayTitle: "Short retention loop",
          summary: "Short retention loop with details",
          mainPoints: ["Cut onboarding to two steps", "Show first value immediately"],
          createdAt: Date.UTC(2026, 10, 13),
          publishedAt: Date.UTC(2026, 9, 20),
        }}
        postId="src_3"
        organizationId="org_1"
        preferUploadDate
        href="/app/org_1/posts/src_3"
        onOpen={noop}
        onSearchCreator={noop}
      />,
    );

    expect(html).toContain("Cut onboarding to two steps · Show first value immediately");
    expect(html).toContain("Uploaded 20 Oct 2026");
    expect(html).toContain("YouTube");
  });

  it("renders status pills for non-ready posts and rejects non-https original links", () => {
    expect(detectPostPlatform({ url: "javascript:alert(1)", kind: "url" })).toBeNull();
    expect(detectPostPlatform({ kind: "text" })).toEqual({
      label: "Text note",
      kind: "text",
      url: null,
    });
    expect(matchedExcerpt("Alpha beta", "ab")).toBe("Alpha beta");

    const html = renderToStaticMarkup(
      <LibraryPostRow
        post={{
          _id: "src_4",
          kind: "url",
          state: "failed",
          url: "https://vm.tiktok.com/abc/",
          displayTitle: "TikTok workflow demo",
          createdAt: Date.UTC(2026, 10, 12),
        }}
        postId="src_4"
        organizationId="org_1"
        href="/app/org_1/posts/src_4"
        onOpen={noop}
        onSearchCreator={noop}
      />,
    );

    expect(html).toContain("Needs attention");
    expect(html).toContain('data-state="failed"');
    expect(html).toContain("TikTok");
  });
});

describe("PostsToolbar", () => {
  it("shows active filter chips, mobile filter count badge, and clear-all action", () => {
    const html = renderToStaticMarkup(
      <PostsToolbar
        search=""
        onSearchChange={noop}
        categories={[{ key: "pricing", name: "Pricing", count: 4 }]}
        category="pricing"
        onCategoryChange={noop}
        filter="all"
        defaultFilter="ready"
        onFilterChange={noop}
        uploaded="30"
        onUploadedChange={noop}
        sort="published"
        onSortChange={noop}
        onClearAll={noop}
      />,
    );

    expect(html).toContain("posts-filters-badge");
    expect(html).toContain(">4<");
    expect(html).toContain('aria-label="Remove category filter Pricing"');
    expect(html).toContain('aria-label="Reset status filter from All posts"');
    expect(html).toContain("Uploaded: Past 30 days");
    expect(html).toContain("Sort: Recently uploaded");
    expect(html).toContain("Clear all");
    expect(html).toContain("<kbd");
  });

  it("replaces Sort selector with Relevance indicator and shows Clear search button while searching", () => {
    const html = renderToStaticMarkup(
      <PostsToolbar
        search="onboarding"
        onSearchChange={noop}
        categories={[]}
        category=""
        onCategoryChange={noop}
        filter="ready"
        defaultFilter="ready"
        onFilterChange={noop}
        uploaded=""
        onUploadedChange={noop}
        sort="newest"
        onSortChange={noop}
        onClearAll={noop}
      />,
    );

    expect(html).toContain('aria-label="Clear search"');
    expect(html).toContain("Relevance");
    expect(html).not.toContain('aria-label="Sort posts');
  });
});

describe("Posts page tab removal and loading skeleton", () => {
  it("removes Knowledge and Shared posts tabs from Console and omits insight skeletons", () => {
    const consoleSource = readFileSync(
      resolve(import.meta.dirname, "components/console.tsx"),
      "utf8",
    );
    expect(consoleSource).not.toContain("posts-sections");
    expect(consoleSource).not.toContain("library-post-insights");

    const loadingSource = readFileSync(
      resolve(import.meta.dirname, "app/app/[org]/posts/loading.tsx"),
      "utf8",
    );
    expect(loadingSource).not.toContain("posts-route-tabs");

    const skeletonHtml = renderToStaticMarkup(<PostsListPlaceholder />);
    expect(skeletonHtml).not.toContain("library-post-insights");
    expect(skeletonHtml).toContain("posts-search-row");
  });
});
