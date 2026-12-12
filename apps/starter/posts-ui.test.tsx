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
import { PostOriginals } from "./components/post-source-media";
import { PostTextCard, featuredTextLink } from "./components/post-text-card";
import { PostStandaloneResources } from "./components/post-resource-card";
import { extractPostExternalUrl } from "./lib/use-website-preview";
import {
  detectImageMime,
  extractWebsitePreviewMeta,
  isSocialPostHost,
  safeWebsitePreviewUrl,
} from "./lib/website-preview";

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

  it("renders the Layered Insight Cards SVG fallback for posts without media or OG preview", () => {
    const html = renderToStaticMarkup(
      <LibraryPostRow
        post={{
          _id: "src_quote",
          kind: "url",
          state: "ready",
          url: "https://x.com/ronykax/status/123",
          displayTitle: "Draw-icons v2 creates icons in an app's existing style",
          summary: "A text-only announcement for draw-icons v2.",
          preparedService: {
            post: {
              text: "draw-icons v2 is out.\n\nyour agent now draws icons in your app's own style.\n\nhttps://skills.ronykax.com",
            },
          },
          createdAt: Date.UTC(2026, 10, 29),
        }}
        postId="src_quote"
        organizationId="org_1"
        demo
        href="/app/org_1/posts/src_quote"
        onOpen={noop}
        onSearchCreator={noop}
      />,
    );

    expect(html).toContain('data-fallback-artwork="layered-cards"');
    expect(html).toContain("library-post-art-thumb");
    expect(html).toContain('viewBox="0 0 180 240"');
    expect(html).not.toContain("library-post-no-preview");
  });

  it("keeps embedded PostTextCard in normal flow and deduplicates featured links in PostStandaloneResources", () => {
    const textCardCss = readFileSync(
      resolve(import.meta.dirname, "components/post-text-card.module.css"),
      "utf8",
    );
    expect(textCardCss).toMatch(/\.card\[data-embedded\]\s*\{[^}]*position:\s*static/);

    const sampleText =
      "draw-icons v2 is out.\n\nhttps://skills.ronykax.com";
    const featured = featuredTextLink(sampleText);
    expect(featured.link?.url).toBe("https://skills.ronykax.com/");

    const textHtml = renderToStaticMarkup(
      <PostTextCard text={sampleText} embedded enableLinkPreview={false} />,
    );
    expect(textHtml).toContain('data-website-preview-card="compact"');
    expect(textHtml).toContain("skills.ronykax.com");

    const standaloneHtml = renderToStaticMarkup(
      <PostStandaloneResources
        resources={[
          {
            id: "skills.ronykax.com",
            name: "skills.ronykax.com",
            kind: "website",
            url: "https://skills.ronykax.com/",
            mentions: [{ evidenceId: "caption", quote: "https://skills.ronykax.com" }],
            insights: [],
          },
        ]}
        insightIds={[]}
        excludeUrls={["https://skills.ronykax.com/"]}
        enableLinkPreview={false}
      />,
    );
    expect(standaloneHtml).toBe("");
  });
});

describe("Website preview SSRF safety and extraction", () => {
  it("blocks private/non-https/IP URLs and skips social post hosts", () => {
    expect(safeWebsitePreviewUrl("http://127.0.0.1/secret", undefined, { allowHttpUpgrade: true })).toBeNull();
    expect(safeWebsitePreviewUrl("https://localhost/admin")).toBeNull();
    expect(safeWebsitePreviewUrl("https://169.254.169.254/latest/meta-data/")).toBeNull();
    expect(safeWebsitePreviewUrl("https://user:pass@example.com/")).toBeNull();
    expect(safeWebsitePreviewUrl("https://example.com:8443/")).toBeNull();
    expect(safeWebsitePreviewUrl("https://skills.ronykax.com/foo#bar")?.href).toBe(
      "https://skills.ronykax.com/foo",
    );
    expect(isSocialPostHost("x.com")).toBe(true);
    expect(isSocialPostHost("www.instagram.com")).toBe(true);
    expect(isSocialPostHost("skills.ronykax.com")).toBe(false);
    expect(isSocialPostHost("github.com")).toBe(false);
  });

  it("extracts OG metadata, resolves relative image/favicon URLs, and validates image magic bytes", () => {
    const html = `<!doctype html><html><head>
      <title>Fallback title</title>
      <meta property="og:title" content="draw-icons · AI Agent Skill" />
      <meta property="og:description" content="Draws custom SVG icons in your app's style." />
      <meta property="og:image" content="/og.png" />
      <link rel="icon" href="/favicon.svg" />
    </head><body>ignored</body></html>`;
    const meta = extractWebsitePreviewMeta(html, new URL("https://skills.ronykax.com/"));
    expect(meta).toEqual({
      url: "https://skills.ronykax.com/",
      hostname: "skills.ronykax.com",
      title: "draw-icons · AI Agent Skill",
      description: "Draws custom SVG icons in your app's style.",
      siteName: null,
      imageUrl: "https://skills.ronykax.com/og.png",
      faviconUrl: "https://skills.ronykax.com/favicon.svg",
    });

    expect(
      extractPostExternalUrl({
        url: "https://x.com/ronykax/status/123",
        preparedService: { post: { text: "Check https://skills.ronykax.com" } },
      }),
    ).toBe("https://skills.ronykax.com/");

    expect(
      detectImageMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"),
    ).toBe("image/png");
    expect(detectImageMime(Buffer.from("<html>not an image</html>"), "image/png")).toBeNull();
  });
});

describe("Consistent platform brand icons and post author avatar visibility", () => {
  it("renders matching brand SVG icons across PostOriginals and LibraryPostRow for all major platforms", () => {
    const cases = [
      ["https://www.instagram.com/reel/abc123/", "instagram", "Instagram"],
      ["https://vm.tiktok.com/abc/", "tiktok", "TikTok"],
      ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube", "YouTube"],
      ["https://x.com/builder/status/123", "x", "X"],
      ["https://www.reddit.com/r/design/comments/abc/test/", "reddit", "Reddit"],
      ["https://www.linkedin.com/posts/example_123", "linkedin", "LinkedIn"],
      ["https://www.facebook.com/watch/?v=123", "facebook", "Facebook"],
      ["https://vimeo.com/123456", "vimeo", "Vimeo"],
      ["https://www.threads.net/@example/post/123", "threads", "Threads"],
      ["https://bsky.app/profile/example.bsky.social/post/123", "bluesky", "Bluesky"],
      ["https://github.com/vercel/next.js", "github", "GitHub"],
    ] as const;

    for (const [url, kind, label] of cases) {
      const detected = detectPostPlatform({ url, kind: "url" });
      expect(detected?.kind).toBe(kind);
      expect(detected?.label).toBe(label);

      const originalHtml = renderToStaticMarkup(<PostOriginals urls={[url]} />);
      expect(originalHtml).toContain(`data-platform-icon="${kind}"`);
      expect(originalHtml).toContain(`aria-label="Open original on ${label}"`);
      expect(originalHtml).toContain("<svg");

      const labeledHtml = renderToStaticMarkup(
        <PostOriginals urls={[url]} showLabels />,
      );
      expect(labeledHtml).toContain(`data-platform-icon="${kind}"`);
      expect(labeledHtml).toContain(`Original on ${label}`);

      const rowHtml = renderToStaticMarkup(
        <LibraryPostRow
          post={{
            _id: `src_${kind}`,
            kind: "url",
            state: "ready",
            url,
            displayTitle: `${label} post`,
            createdAt: Date.UTC(2026, 10, 13),
          }}
          postId={`src_${kind}`}
          organizationId="org_1"
          href={`/app/org_1/posts/src_${kind}`}
          onOpen={noop}
          onSearchCreator={noop}
        />,
      );
      expect(rowHtml).toContain(`data-platform-icon="${kind}"`);
      expect(rowHtml).not.toContain("library-post-platform-glyph");
    }
  });

  it("gives the post author avatar a visible border and preserves contrast on mobile", () => {
    const feedCss = readFileSync(
      resolve(import.meta.dirname, "components/home-feed.module.css"),
      "utf8",
    );
    expect(feedCss).toMatch(/\.avatar\s*\{[^}]*border:\s*1px\s+solid/);
    expect(feedCss).not.toMatch(/@media\s*\(max-width:\s*1099px\)[\s\S]*?\.avatar\s*\{[^}]*background:\s*var\(--panel\)/);
    expect(feedCss).toMatch(/\.post\[data-feed-layout\]\s+\.creator\s+button\s*\{[^}]*color:\s*var\(--ink\)/);
    expect(feedCss).toMatch(/\.feed\s+\.creator\s+:global\(\.post-advanced-trigger\)\s*\{[^}]*color:\s*var\(--ink\)/);

    const carbonCss = readFileSync(
      resolve(import.meta.dirname, "app/carbon-app.css"),
      "utf8",
    );
    expect(carbonCss).toMatch(/\.library-post-copy\s+h2\s+\.source-hitarea\s*\{[^}]*border-radius:\s*0\b/);
    expect(carbonCss).toMatch(/\.library-post-creator\s+:is\(a,\s*button\)\s*\{[^}]*border-radius:\s*0\b/);
  });
});
