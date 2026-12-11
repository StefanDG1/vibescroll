import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProposalArtifact } from "./components/assistant-elements/proposal-artifact";
import { PostEngagement } from "./components/post-engagement";
import { FeedPostCardCore } from "./components/home-feed-post-core";
import { HomeFeed } from "./components/home-feed";
import { ProposalArtifactCore } from "./components/assistant-elements/proposal-artifact-core";
import { ProjectMark } from "./components/project-mark";
import { PostLinkText, PostTextCard } from "./components/post-text-card";
import { WorkProjects } from "./components/work-screens";
import { feedDemoDetails } from "./lib/home-feed-demo";

const backendMock = vi.hoisted(() => ({ query: vi.fn(), backend: vi.fn() }));
vi.mock("./lib/backend", () => ({
  backend: backendMock.backend,
  api: {
    product: { detail: "detail", repositories: "repositories" },
    projectRecommendations: { read: "recommendations" },
  },
}));
import { GET } from "./app/api/feed/[id]/route";
beforeEach(() => backendMock.query.mockResolvedValue(null));
afterEach(() => vi.resetAllMocks());

it("renders one destination preview for a standalone post link and keeps other safe links inline", () => {
  const html = renderToStaticMarkup(createElement(PostTextCard, {
    text: "Icon examples at (https://example.org/wiki/Icons_(software)).\n\nhttps://example.com/draw-icons?v=9\nMore at www.example.net/tools, or review the draft.",
  }));
  expect(html).toContain('href="https://example.org/wiki/Icons_(software)"');
  expect(html).toContain('href="https://www.example.net/tools"');
  expect(html).toContain(">draw icons</strong>");
  expect(html.match(/href="https:\/\/example\.com\/draw-icons\?v=9"/g)).toHaveLength(1);
});

it("leaves credentials, executable schemes and technical filenames as text", () => {
  const input = "https://name:password@example.org/private javascript:alert(1) claude-skills-founder/commands/pricing-strategy.md";
  const html = renderToStaticMarkup(createElement(PostLinkText, { text: input }));
  expect(html).toBe(input);
});

it("shares the full post scene without leaking website image endpoints into the MCP presentation", () => {
  const detail = feedDemoDetails["feed-demo-0"];
  const html = renderToStaticMarkup(
    createElement(FeedPostCardCore, {
      post: {
        id: detail.id,
        title: detail.title,
        authorName: detail.authorName,
        kind: "instagram",
        thumbnailAssetIds: [],
      },
      detail,
      active: true,
      demo: false,
      readOnly: true,
      organizationId: "workspace",
      call: async () => ({}),
      base: "https://scroll.companynerve.com/app/workspace",
      onReaction: () => {},
      onVisible: () => {},
      onRetry: () => {},
      showTour: false,
      projectPanel: createElement("p", null, "Authorized project actions"),
      endLabel: "End of this bounded page",
    }),
  );
  for (const column of ["source", "insights", "plans"])
    expect(html).toContain(`data-feed-column="${column}"`);
  expect(html).toContain(detail.insights[0].claim);
  expect(html).toContain("Authorized project actions");
  expect(html).not.toMatch(/\/api\/evidence|src="\/icon.svg|You’re up to date/);
  const plan = renderToStaticMarkup(
    createElement(ProposalArtifactCore, {
      proposal: detail.proposals[0],
      href: "https://scroll.companynerve.com/app/workspace/proposals/plan",
      transport: "mcp",
      initiallyOpen: true,
    }),
  );
  expect(plan).toContain("Approve &amp; create issue");
  expect(plan).toContain("Plan discussion");
  expect(plan).not.toContain('src="/icon.svg"');
  expect(plan).not.toContain("/api/github/project-icon/");
});

it("uses the same repository favicon in Home recommendations and saved proposal cards", () => {
  const original = feedDemoDetails["feed-demo-0"];
  const recommendedId = "r".repeat(32);
  const proposalRepositoryId = "p".repeat(32);
  const detail = {
    ...original,
    proposals: [{ ...original.proposals[0], projectId: proposalRepositoryId }],
    suggestions: {
      ...original.suggestions,
      items: original.suggestions.items.slice(0, 1).map((project) => ({ ...project, id: recommendedId })),
    },
  };
  const html = renderToStaticMarkup(createElement(FeedPostCardCore, {
    post: { id: detail.id, title: detail.title, authorName: null, kind: "text", thumbnailAssetIds: [] },
    detail,
    active: true,
    demo: false,
    readOnly: true,
    organizationId: "workspace",
    call: async () => ({}),
    base: "/app/workspace",
    onReaction: () => {},
    onVisible: () => {},
    onRetry: () => {},
    renderProjectMark: (props) => createElement(ProjectMark, props),
    renderProposal: (props) => createElement(ProposalArtifact, props),
  }));
  expect(html).toContain(`/api/github/project-icon/${recommendedId}`);
  expect(html).toContain(`/api/github/project-icon/${proposalRepositoryId}`);
});

it("keeps the preview and linked analysis together on the first Home and full post slide", () => {
  const detail = {
    ...feedDemoDetails["feed-demo-0"],
    summary: "See https://example.com/design for the key design decisions.",
  };
  for (const fullReader of [false, true]) {
    const html = renderToStaticMarkup(createElement(FeedPostCardCore, {
      post: { id: detail.id, title: detail.title, authorName: null, kind: "instagram", thumbnailAssetIds: [] },
      detail,
      active: true,
      current: true,
      mode: "browse",
      demo: true,
      fullReader,
      renderImage: ({ src, alt }) => createElement("img", { src, alt }),
      readOnly: true,
      organizationId: "workspace",
      call: async () => ({}),
      base: "/app/workspace",
      onReaction: () => {},
      onVisible: () => {},
      onRetry: () => {},
    }));
    const firstSlide = html.split('data-gallery-slide="0"')[1].split('data-gallery-slide="1"')[0];
    expect(firstSlide).toMatch(/<img[^>]+>.*data-post-summary/);
    expect(firstSlide).toContain('href="https://example.com/design"');
    expect(html.match(/data-post-summary/g)).toHaveLength(1);
    expect(html.match(/data-gallery-slide="/g)).toHaveLength(detail.insights.length + 1);
    expect(html).not.toContain(">Post summary<");
  }
});

it("puts a text-only original and every insight on separate Home cards with category links", () => {
  const original = feedDemoDetails["feed-demo-0"];
  const detail = { ...original, caption: "A useful excerpt from the original post." };
  const html = renderToStaticMarkup(createElement(FeedPostCardCore, {
    post: { id: detail.id, title: detail.title, authorName: null, kind: "text", thumbnailAssetIds: [] },
    detail,
    active: true,
    current: true,
    mode: "browse",
    demo: false,
    readOnly: true,
    organizationId: "workspace",
    call: async () => ({}),
    base: "/app/workspace",
    onReaction: () => {},
    onVisible: () => {},
    onRetry: () => {},
  }));
  expect(html.match(/data-gallery-slide="/g)).toHaveLength(detail.insights.length + 1);
  expect(html).toContain("data-text-poster");
  expect(html).toContain(detail.caption);
  expect(html).toContain('href="/app/workspace/posts?category=product_design"');
  expect(html).toContain(detail.insights[0].claim);
});

it("shows distinct link requesters as a count, rather than an outbound Share action", () => {
  const html = renderToStaticMarkup(
    createElement(PostEngagement, {
      likes: 1,
      requests: 2,
      onLike: () => {},
      onSettings: () => {},
    }),
  );
  expect(html).toContain("2 people have requested this post");
  expect(html).not.toContain('role="tooltip"');
  expect(html).toContain("lucide-users");
  expect(html).not.toMatch(/Share post|Share this post|lucide-share/);
  expect(html).toContain('aria-label="Like post"');
  expect(html).toContain('aria-label="Post settings"');
});

it("does not invent a zero when request tracking is unavailable", () => {
  const html = renderToStaticMarkup(
    createElement(PostEngagement, { onSettings: () => {} }),
  );
  expect(html).toContain("Post request count unavailable");
  expect(html).not.toContain("0 people");
});

it("keeps a real topic-fit disclosure on a collapsed saved plan with clearly disabled preview actions", () => {
  const detail = feedDemoDetails["feed-demo-0"];
  const html = renderToStaticMarkup(
    createElement(ProposalArtifact, {
      proposal: detail.proposals[0],
      fit: detail.suggestions.items[0].fit,
      href: "/proposal/real",
    }),
  );
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain("Topic fit");
  expect(html).toContain("100");
  expect(html).toContain("Plan options for VibeScroll");
  expect(html).toContain("Approve &amp; create issue");
  expect(html).toMatch(
    /<button(?=[^>]*disabled)(?=[^>]*title="Issue creation)[^>]*>/,
  );
  expect(html).toContain("Proposal discussion, not connected yet");
  expect(html).not.toMatch(/Needs changes|Assistant replied/);
});

it("does not score a planning seed as a ready proposal", () => {
  const detail = feedDemoDetails["feed-demo-0"];
  const html = renderToStaticMarkup(
    createElement(ProposalArtifact, {
      proposal: { ...detail.proposals[0], disposition: "needs_context" },
      fit: detail.suggestions.items[0].fit,
      href: "/proposal/real",
    }),
  );
  expect(html).toContain("Draft");
  expect(html).not.toContain("Topic fit");
});

it("requires a workspace before querying saved content", async () => {
  const response = await GET(
    new Request("https://example.com/api/feed/source"),
    { params: Promise.resolve({ id: "source" }) },
  );
  expect(response.status).toBe(404);
  expect(backendMock.backend).not.toHaveBeenCalled();
});

it("returns no source or project text after an authorization failure", async () => {
  backendMock.backend.mockResolvedValue({ query: backendMock.query });
  backendMock.query.mockRejectedValueOnce(Error("Organization unavailable."));
  backendMock.query.mockResolvedValueOnce([
    { profile: "private-project-text" },
  ]);
  const response = await GET(
    new Request("https://example.com/api/feed/source?organizationId=workspace"),
    { params: Promise.resolve({ id: "source" }) },
  );
  expect(response.status).toBe(403);
  expect(await response.text()).toBe('{"error":"Post unavailable."}');
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});

it("distinguishes a transient feed detail failure from a missing post", async () => {
  backendMock.backend.mockResolvedValue({ query: backendMock.query });
  backendMock.query.mockRejectedValueOnce(Error("Private upstream diagnostic"));
  backendMock.query.mockResolvedValue([]);
  const response = await GET(
    new Request("https://example.com/api/feed/source?organizationId=workspace"),
    { params: Promise.resolve({ id: "source" }) },
  );
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "Post unavailable." });
});

it("projects only authorized feed content and binds source, project and recommendation reads to the workspace", async () => {
  backendMock.backend.mockResolvedValue({ query: backendMock.query });
  backendMock.query.mockResolvedValueOnce({
    _id: "source",
    organizationId: "workspace",
    title: "Saved title",
    kind: "url",
    state: "ready",
    generation: 1,
    analysisVersion: { id: "version" },
    categoryKeys: ["coding"],
    analysis: {
      insights: [
        {
          id: "idea",
          title: "Helpful idea",
          claim: "Use this idea",
          evidence: [{ private: "not-needed-in-feed" }],
        },
      ],
    },
    transcript: "private full transcript",
    proposals: [],
  });
  backendMock.query.mockResolvedValueOnce([
    {
      _id: "project",
      fullName: "Owned project",
      enabled: true,
      confirmed: true,
      status: "connected",
      profile: "purpose: coding\n\ngoals: software",
      privateField: "not-for-browser",
    },
  ]);
  const response = await GET(
    new Request("https://example.com/api/feed/source?organizationId=workspace"),
    { params: Promise.resolve({ id: "source" }) },
  );
  expect(response.status).toBe(200);
  const detail = await response.json();
  expect(detail.analysisVersionId).toBe("version");
  expect(detail.insights[0].claim).toBe("Use this idea");
  expect(detail.projects).toEqual([{ id: "project", name: "Owned project" }]);
  expect(JSON.stringify(detail)).not.toMatch(
    /private full transcript|not-for-browser|not-needed-in-feed|purpose: coding/,
  );
  expect(
    backendMock.query.mock.calls.map((call) => call[1].organizationId),
  ).toEqual(["workspace", "workspace", "workspace"]);
  expect(backendMock.query.mock.calls[0][1].id).toBe("source");
  expect(backendMock.query.mock.calls[2][1].sourceId).toBe("source");
});

it("keeps failed or in-progress sources out of the analyzed feed", async () => {
  backendMock.backend.mockResolvedValue({ query: backendMock.query });
  backendMock.query.mockResolvedValueOnce({ state: "running" });
  backendMock.query.mockResolvedValueOnce([]);
  const response = await GET(
    new Request("https://example.com/api/feed/source?organizationId=workspace"),
    { params: Promise.resolve({ id: "source" }) },
  );
  expect(response.status).toBe(404);
});

it("renders the Advanced settings trigger on Home feed posts", () => {
  const html = renderToStaticMarkup(
    createElement(HomeFeed, {
      organizationId: "demo",
      demo: true,
      readOnly: true,
      call: async () => ({}),
      onSave: () => {},
      onPosts: () => {},
    }),
  );
  expect(html).toContain('class="post-advanced-trigger"');
  expect(html).toContain("Advanced settings");
});

it("replaces Context reviewed pills with proposal counts and review actions on healthy Work projects", () => {
  const html = renderToStaticMarkup(
    createElement(WorkProjects, {
      organizationId: "org",
      repositories: [
        { _id: "repo-1", fullName: "owner/vibescroll-acceptance-20261007", enabled: true, confirmed: true, status: "connected" },
        { _id: "repo-2", fullName: "owner/needs-setup", enabled: true, confirmed: false, status: "connected" },
        { _id: "repo-3", fullName: "owner/idle-repo", enabled: true, confirmed: true, status: "connected" },
      ],
      proposals: [
        {
          _id: "prop-1",
          repositoryId: "repo-1",
          title: "Ready plan",
          disposition: "relevant",
          review: "unreviewed",
          detail: { proposedChange: "Tighten footer", acceptanceCriteria: ["Passes check"] },
        },
      ],
      onManage: () => {},
    }),
  );
  expect(html).not.toContain("Context reviewed");
  expect(html).toContain("Review context");
  expect(html).toContain("No proposals");
  expect(html).toContain("1 proposal");
  expect(html).toContain("1 to review");
  expect(html).toContain("work-project-review-chip");
});

it("marks active slide media state and enables ambient backdrop framing on browse thumbnails", () => {
  const detail = {
    ...feedDemoDetails["feed-demo-0"],
    thumbnailAssetIds: ["asset-1"],
  };
  const ambientCalls: boolean[] = [];
  const html = renderToStaticMarkup(
    createElement(FeedPostCardCore, {
      post: { id: detail.id, title: detail.title, authorName: null, kind: "instagram", thumbnailAssetIds: ["asset-1"] },
      detail,
      active: true,
      current: true,
      mode: "browse",
      demo: false,
      readOnly: true,
      organizationId: "workspace",
      call: async () => ({}),
      base: "/app/workspace",
      onReaction: () => {},
      onVisible: () => {},
      onRetry: () => {},
      renderThumbnail: (props) => {
        ambientCalls.push(Boolean(props.ambient));
        return createElement("span", { className: "source-thumb" });
      },
    }),
  );
  expect(html).toContain('data-active-slide-media="true"');
  expect(html).toContain("data-post-header");
  expect(html).toContain("data-post-slide-copy");
  expect(html).toContain("data-mini-post-strip");
  expect(html).not.toContain("Open full post");
  expect(html).not.toContain("data-quick-apply");
  expect(html).not.toContain('data-slot="post-engagement"');
  expect(html).not.toContain('aria-label="Like post"');
  expect(html).not.toContain("Previous slide");
  expect(html).not.toContain("Next slide");
  expect(html).not.toContain(">Insight 1 of ");
  expect(html).not.toContain("slideEyebrow");
  expect(ambientCalls.some(Boolean)).toBe(true);
});

it("keeps post title and categories outside the first slide and omits redundant resource-only slides", () => {
  const baseDetail = feedDemoDetails["feed-demo-0"];
  const detail = {
    ...baseDetail,
    resources: [
      {
        id: "res-attached",
        name: "godly.website",
        url: "https://godly.website",
        kind: "website" as const,
        mentions: [],
        insights: [{ insightId: baseDetail.insights[0].id, note: "Gallery reference" }],
      },
      {
        id: "res-standalone",
        name: "owner/standalone-repo",
        url: "https://github.com/owner/standalone-repo",
        kind: "repository" as const,
        mentions: [],
        insights: [],
      },
    ],
  };
  const html = renderToStaticMarkup(
    createElement(FeedPostCardCore, {
      post: { id: detail.id, title: detail.title, authorName: null, kind: "instagram", thumbnailAssetIds: ["asset-1"] },
      detail,
      active: true,
      current: true,
      mode: "browse",
      demo: false,
      readOnly: true,
      organizationId: "workspace",
      call: async () => ({}),
      base: "/app/workspace",
      onReaction: () => {},
      onVisible: () => {},
      onRetry: () => {},
    }),
  );
  const headerHtml = html.split("data-post-header")[1].split("data-mini-post-strip")[0];
  const firstSlide = html.split('data-gallery-slide="0"')[1].split('data-gallery-slide="1"')[0];
  expect(headerHtml).toContain(detail.title);
  expect(headerHtml).toContain('aria-label="Categories"');
  expect(firstSlide).not.toContain('aria-label="Categories"');
  expect(firstSlide).toContain("owner/standalone-repo");
  expect(html.match(/data-gallery-slide="/g)).toHaveLength(detail.insights.length + 1);
  expect(html).not.toContain("data-resource-slide");
  expect(html).toContain("godly.website");
});
