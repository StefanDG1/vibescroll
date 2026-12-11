import { expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UsageSummary } from "./components/usage-summary";
import { CreditMeter } from "./components/assistant-elements/credit-meter";
import { ProposalArtifactCore } from "./components/assistant-elements/proposal-artifact-core";
import { ProposalChatComposer } from "./components/assistant-elements/proposal-chat-composer";
import { ProjectFitBreakdown } from "./components/assistant-elements/project-fit-breakdown";
import { usageOverview } from "../../packages/billing/usage-overview";
import { suggestProjects } from "./lib/project-suggestions";
import { InsightDiscovery } from "./components/insight-discovery";
import { discoveryPage } from "../../packages/reader/discovery";
import {
  ProcessingAccountSummary,
  processingAccountView,
} from "./components/processing-account-summary";

const proposalFixture = vi.hoisted(() => ({ work: {} as Record<string, unknown> }));
vi.mock("./lib/use-proposal-work", () => ({ useProposalWork: () => proposalFixture.work }));

it.each([
  { name: "ready", draft: "", action: "Start PR" },
  { name: "revision", draft: "Change the integration scope", action: "Update proposal" },
  { name: "issue preview", draft: "", action: "Create tracking issue" },
  { name: "direct handoff", draft: "", action: "Open in Codex" },
  { name: "tracked", draft: "", action: "Open in Codex" },
  { name: "starting", draft: "", action: "Working on your proposal" },
  { name: "generating", draft: "", action: "Working on your proposal" },
])("shows the correct next action for a $name proposal", ({ name, draft, action }) => {
  const issue = { url: "https://github.com/example/project/issues/1" };
  proposalFixture.work = {
    current: { version: 2, discussionRevision: 1, contextHash: "context" },
    snapshot: {
      version: 2, current: true, discussionRevision: 1, contextHash: "context", generatedVersion: 2,
      body: { disposition: "relevant", proposedChange: "Use the existing editor.", acceptanceCriteria: ["Keyboard navigation works"] },
      operation: name === "generating" ? { state: "running" } : undefined,
      handoff:
        name === "tracked"
          ? { id: "work_tracked01", publication: issue }
          : name === "direct handoff"
            ? { id: "work_direct01", repository: "example/project" }
            : undefined,
    },
    draft, messages: [], updateDraft: vi.fn(), quote: { version: 2, discussionRevision: 1, maximumCredits: 3 },
    starting: name === "starting",
    issuePreview: name === "issue preview" ? { version: 2, contextHash: "context", visibility: "private", repository: "example/project" } : undefined,
  };
  const html = renderToStaticMarkup(createElement(ProposalArtifactCore, {
    proposal: { id: "proposal", title: "Improve editor", projectId: "project", projectName: "example/project", version: 2, review: "unreviewed", disposition: "relevant", acceptanceCriteria: [] },
    href: "/app/org/proposals/proposal", presentation: "reader", popup: true, enabled: true,
  }));
  expect(html).toContain(action);
  expect(html).toContain("data-proposal-progress");
  expect(html).not.toContain("Checking availability");
  if (name === "issue preview") expect(html).toContain("Private GitHub issue");
  if (name === "direct handoff") {
    const encoded = html.match(/href="(codex:\/\/[^"]+)"/)?.[1];
    expect(encoded).toBeDefined();
    const launch = new URL(encoded!.replaceAll("&amp;", "&"));
    expect(launch.searchParams.get("originUrl")).toBe("https://github.com/example/project.git");
    const prompt = launch.searchParams.get("prompt");
    expect(prompt).toContain("<!-- vibescroll-handoff:work_direct01 -->");
    expect(prompt).toContain("https://scroll.companynerve.com/app/org/proposals/proposal");
    expect(prompt).toContain("report_project_outcome");
    expect(html).not.toContain("Tracking issue");
  }
  if (name === "tracked") {
    const encoded = html.match(/href="(codex:\/\/[^"]+)"/)?.[1];
    expect(encoded).toBeDefined();
    const launch = new URL(encoded!.replaceAll("&amp;", "&"));
    expect(launch.searchParams.get("originUrl")).toBe("https://github.com/example/project.git");
    const prompt = launch.searchParams.get("prompt");
    expect(prompt).toContain("https://github.com/example/project/issues/1");
    expect(prompt).toContain("https://scroll.companynerve.com/app/org/proposals/proposal");
    expect(prompt).toContain("Use profileId org");
    expect(prompt).toContain("report_project_outcome");
  }
  if (name === "starting" || name === "generating") {
    expect(html).not.toContain("Generate proposal");
    expect(html).not.toContain("data-proposal-chat-input");
  }
});

it("renders the Assistant UI proposal input beside one primary action", () => {
  const html = renderToStaticMarkup(createElement(ProposalChatComposer, {
    value: "Review keyboard access",
    onChange: () => {},
    placeholder: "Add a direction for this proposal",
    action: { label: "Update proposal", run: () => {}, title: "Uses at most 3 credits" },
  }));
  expect(html).toContain("data-proposal-chat-input");
  expect(html).toContain("Review keyboard access");
  expect(html.match(/type="submit"/g)).toHaveLength(1);
  expect(html).not.toContain("Up to 3 credits");
});

it("surfaces disposition context, zero-credit draft promotion, expected impact, guardrails, and free note fallback", () => {
  proposalFixture.work = {
    snapshot: {
      version: 2,
      current: true,
      discussionRevision: 1,
      contextHash: "context",
      generatedVersion: 2,
      sourceId: "source",
      projectId: "project",
      analysisVersionId: "v1",
      insightIds: ["i1"],
      body: {
        disposition: "needs_context",
        currentProblem: "Users lose scroll context",
        proposedChange: "Add scroll-linked morph",
        benefitHypothesis: "Keeps active insight visible while browsing proposals.",
        risks: ["Avoid blocking native touch scrolling"],
        nonGoals: ["Do not redesign desktop rail"],
        verificationNeeds: ["Verify 390px and 1440px viewports"],
        steps: ["Measure slide heights", "Scrub morph progress"],
        acceptanceCriteria: ["Pagination stays fixed across slides"],
      },
    },
    canSaveEdit: true,
    draft: "Keep the transition subtle",
    error: "The provider allowance cannot cover this request.",
    recovery: { title: "Processing budget unavailable", detail: "Budget paused", action: "refresh_quote", confirmedRejection: true },
    messages: [],
    updateDraft: vi.fn(),
    saveComment: vi.fn(),
    saveEdit: vi.fn(),
    quote: undefined,
  };
  const html = renderToStaticMarkup(createElement(ProposalArtifactCore, {
    proposal: {
      id: "proposal",
      title: "Scroll-linked morph",
      projectId: "project",
      projectName: "example/project",
      version: 2,
      review: "unreviewed",
      disposition: "needs_context",
      acceptanceCriteria: [],
    },
    href: "/app/org/proposals/proposal",
    presentation: "reader",
    popup: true,
    enabled: true,
  }));
  expect(html).toContain("Needs context");
  expect(html).toContain("Approve draft for PR");
  expect(html).toContain("Expected impact");
  expect(html).toContain("Guardrails &amp; verification");
  expect(html).toContain("Save note (0 credits)");
  expect(html).toContain("Edit");
});

it("shows no invented source nodes before a search result and renders returned insight citations immediately", () => {
  const loading = renderToStaticMarkup(
    createElement(InsightDiscovery, {
      page: null,
      query: "onboarding",
      busy: true,
      onOpen: () => {},
      onMore: () => {},
    }),
  );
  expect(loading).toContain("Looking for matching posts and insights");
  expect(loading).not.toContain('viewBox="0 0 600 88"');
  expect(loading).not.toContain("0 sources");
  const page = discoveryPage({
    mode: "hybrid",
    profile_id: "p",
    grant_version: 1,
    posts: [
      {
        id: "post",
        fetch_id: "post",
        title: "Real cited source",
        url: "https://scroll.companynerve.com/app/p/posts/post",
        reference: { generation: 1, revision: 2 },
      },
    ],
    matches: [
      {
        id: "post~idea",
        post_id: "post",
        kind: "insight",
        title: "Use the useful result first",
        excerpt: "Retained supporting excerpt.",
      },
    ],
    exhausted: false,
    has_more: true,
    next_cursor: "next",
    coverage: "Bounded partial page.",
  });
  const html = renderToStaticMarkup(
    createElement(InsightDiscovery, {
      page,
      query: "onboarding",
      busy: false,
      onOpen: () => {},
      onMore: () => {},
    }),
  );
  expect(html).toContain("Partial results");
  expect(html).toContain("Use the useful result first");
  expect(html).toContain("Real cited source");
  expect(html).toContain("Retained supporting excerpt.");
  expect(html).toContain("Continue search");
  expect(html).toContain("1 matching insights");
  expect((html.match(/<path /g) ?? []).length).toBeGreaterThanOrEqual(1);
});
it("keeps unavailable financial scope distinct from an actual zero and validates canonical credit observations", () => {
  const unavailable = renderToStaticMarkup(
    createElement(ProcessingAccountSummary, {
      account: null,
      unavailable: true,
      onOpen: () => {},
    }),
  );
  expect(unavailable).toContain("Credits unavailable for this connection");
  expect(unavailable).not.toContain("0 credits");
  expect(processingAccountView({ availableCredits: 300 })).toBeNull();
  const account = processingAccountView({
    version: "processing-account-v1",
    availableCredits: 0,
    reservedCredits: 11,
    expiredReservedCredits: 3,
    observedAt: 1000,
    nextExpiry: null,
    allowanceKind: "admin",
    monthlyAllowance: 300,
    nextRenewal: 2000,
    processing: {
      allowed: false,
      reason: "QUOTA_EXCEEDED",
      message: "Hourly capacity is used.",
      dimension: "hour",
      retryAt: 3000,
      limit: 20,
      used: 20,
    },
    reviewUrl: "https://scroll.companynerve.com/app/p/usage",
  });
  expect(account?.reservedCredits).toBe(11);
  const zero = renderToStaticMarkup(
    createElement(ProcessingAccountSummary, { account, onOpen: () => {} }),
  );
  expect(zero).toContain("0 credits available");
});

it("shows real credit use independently of the recent page and keeps expired holds separate", () => {
  const usage = usageOverview(
    {
      wallet: {},
      pools: [
        { granted: 300, spent: 101, reserved: 19 },
        { granted: 50, spent: 20, reserved: 10, expiresAt: 100 },
      ],
      entries: [],
    },
    100,
  );
  const html = renderToStaticMarkup(
    createElement(UsageSummary, { usage, organizationId: "owner" }),
  );
  expect(html).toContain('data-slot="credit-meter"');
  expect(html).toContain("180 available");
  expect(html).toContain(">101</dd>");
  expect(html).toContain(">19</dd>");
  expect(html).toContain("10 reserved credits belong to");
  expect(html).not.toMatch(/\$|USD|monthly|this month/i);
  expect(
    renderToStaticMarkup(
      createElement(CreditMeter, { used: NaN, available: 1, reserved: 0 }),
    ),
  ).toContain("unavailable");
});

it("shows bounded topic arithmetic with missing matches and explicitly unscored history", () => {
  const fit = suggestProjects({ categoryKeys: ["marketing", "coding", "ai"] }, [
    {
      _id: "p",
      fullName: "owned/example",
      enabled: true,
      confirmed: true,
      status: "connected",
      profile:
        "purpose: Marketing analytics\n\nnonGoals: AI or code generation",
    },
  ]).items[0].fit;
  const html = renderToStaticMarkup(
    createElement(ProjectFitBreakdown, { fit, projectName: "owned/example" }),
  );
  expect(html).toContain("33 out of 100");
  expect(html).toContain("1 of 3 post topics");
  expect(html).toContain("No matching terms");
  expect(html).toContain("expected benefit are not scored yet");
  expect(html).not.toMatch(/probability|guaranteed|strong match/i);
});
