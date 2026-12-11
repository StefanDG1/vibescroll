import { afterEach, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement } from "react";
const hooks = vi.hoisted(() => ({
  cells: [] as any[],
  index: 0,
  effects: [] as (() => unknown)[],
  live: undefined as undefined | ((value: any) => void),
  proposalLive: undefined as undefined | ((value: any) => void),
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useId: () => "fit-test",
  useState: (initial: any) => {
    const i = hooks.index++;
    if (!(i in hooks.cells))
      hooks.cells[i] = typeof initial === "function" ? initial() : initial;
    return [
      hooks.cells[i],
      (value: any) => {
        hooks.cells[i] =
          typeof value === "function" ? value(hooks.cells[i]) : value;
      },
    ];
  },
  useRef: (initial: any) =>
    (hooks.cells[hooks.index++] ??= { current: initial }),
  useEffectEvent: (callback: any) => callback,
  useImperativeHandle: (ref: { current: unknown } | undefined, handle: () => unknown) => {
    if (ref) ref.current = handle();
  },
  useEffect: (callback: () => unknown) => {
    hooks.effects.push(callback);
  },
}));
vi.mock("./lib/use-source-live", () => ({
  useProposalLive: (
    _id: string,
    _enabled: boolean,
    callback: (value: any) => void,
  ) => {
    hooks.proposalLive = callback;
  },
  useTrendsLive: (
    _org: string,
    _days: number,
    _day: number,
    _enabled: boolean,
    callback: (value: any) => void,
  ) => {
    hooks.live = callback;
  },
}));
import { ProjectFitBreakdown } from "./components/assistant-elements/project-fit-breakdown";
import { ProjectProposalComposer } from "./components/project-proposal-composer";
import { TrendsDashboard } from "./components/trends-dashboard";
import { useProposalWork } from "./lib/use-proposal-work";
type Node = ReactElement<Record<string, any>>;
function elements(value: unknown): Node[] {
  if (Array.isArray(value)) return value.flatMap(elements);
  if (!isValidElement(value)) return [];
  const node = value as Node;
  return [node, ...elements(node.props.children)];
}
function render(view: () => unknown) {
  hooks.index = 0;
  return elements(view());
}
function chooseDraft(nodes: Node[], project: string) {
  const tile = nodes.find((node) =>
    node.props["aria-describedby"]?.endsWith("-draft-description") &&
    elements(node.props.children).some((child) =>
      child.type === "strong" && child.props.children === project,
    ),
  );
  tile!.props.onClick({ detail: 1 });
}
const fit = {
  rubric: "topic-coverage-v1" as const,
  matched: 0,
  total: 1,
  criteria: [{ category: "coding", matched: false, terms: [] }],
};
const history = {
  samePost: [
    {
      id: "ready",
      title: "Current plan",
      version: 1,
      review: "unreviewed",
      current: true,
    },
  ],
  samePostLimited: false,
  relatedPosts: 0,
  relatedAccepted: 0,
  relatedRejected: 0,
  lastPlanActivityAt: null,
  measuredOutcomes: null,
};
afterEach(() => {
  hooks.cells = [];
  hooks.index = 0;
  hooks.effects = [];
  hooks.live = undefined;
  hooks.proposalLive = undefined;
  vi.unstubAllGlobals();
});

it("uses each acknowledged priority revision without requiring a parent refresh, then honors a newer server revision", async () => {
  let serverPriority: "normal" | "high" | "low" = "normal",
    serverRevision = 0;
  const onPriorityChange = vi.fn(
    async (priority: "normal" | "high" | "low", expectedRevision: number) => {
      expect(expectedRevision).toBe(serverRevision);
      serverRevision++;
      return { priority, revision: serverRevision };
    },
  );
  const view = () =>
    ProjectFitBreakdown({
      fit,
      projectName: "owned/project",
      history,
      priority: serverPriority,
      priorityRevision: serverRevision === 3 ? 3 : 0,
      onPriorityChange,
    });
  let select = render(view).find((n) => n.type === "select")!;
  await select.props.onChange({ target: { value: "high" } });
  select = render(view).find((n) => n.type === "select")!;
  expect(select.props.value).toBe("high");
  await select.props.onChange({ target: { value: "normal" } });
  expect(onPriorityChange.mock.calls.map((c) => c[1])).toEqual([0, 1]);
  serverPriority = "low";
  serverRevision = 3;
  select = render(view).find((n) => n.type === "select")!;
  expect(select.props.value).toBe("low");
  await select.props.onChange({ target: { value: "high" } });
  expect(onPriorityChange.mock.calls.at(-1)![1]).toBe(3);
});

it("opens an existing zero-overlap plan with its score and omits unrelated new suggestions", () => {
  const nodes = render(() =>
    ProjectProposalComposer({
      organizationId: "org",
      sourceId: "source",
      analysisVersionId: "v1",
      insight: { id: "i", title: "Title", claim: "Claim" },
      projects: [{ id: "p", name: "Owned" }],
      suggestions: [
        { id: "unrelated", name: "Unrelated", topics: [], fit },
        { id: "p", name: "Owned", topics: [], fit, history },
      ],
      disabled: false,
      call: vi.fn(),
    }),
  );
  expect(nodes.some((n) => n.props.href === "/app/org/proposals/ready")).toBe(
    true,
  );
  expect(
    nodes.find((n) => n.type === ProjectFitBreakdown)!.props.fit.matched,
  ).toBe(0);
  expect(nodes.some((n) => n.props.children === "Unrelated")).toBe(false);
});

it("lists existing proposals and new recommendations together before Apply is used", () => {
  const projects = [{ id: "alpha", name: "Alpha" }, { id: "beta", name: "Beta" }];
  const proposal = { id: "existing", projectId: "alpha", projectName: "Alpha", title: "Improve imports", version: 1, review: "unreviewed", disposition: "relevant", acceptanceCriteria: [] };
  const call = vi.fn();
  const nodes = render(() => ProjectProposalComposer({
    organizationId: "org", sourceId: "source", analysisVersionId: "v1",
    insight: { id: "i", title: "Title", claim: "Claim" }, projects, compactProjects: projects,
    existingProposals: [proposal], suggestions: [{ ...projects[1], topics: ["coding"] }],
    disabled: false, call, aiFirst: true,
  }));
  const shortlist = nodes.find((node) => node.props["data-project-shortlist"] === true)!;
  expect(shortlist.props.hidden).toBeUndefined();
  const visible = elements(shortlist.props.children);
  expect(visible.some((node) => node.props.children === "Improve imports")).toBe(true);
  expect(visible.some((node) => node.props.children === "Recommended projects")).toBe(true);
  expect(visible.some((node) => node.props.children === "Beta")).toBe(true);
  expect(call).not.toHaveBeenCalled();
});

it("opens the proposal workspace after one project selection", async () => {
  const project = { id: "project-one", name: "One project" };
  const call = vi.fn(async (operation: string) => {
    if (operation === "projectPlanningContext")
      return { contextHash: "a".repeat(64), source: { insights: [{ id: "insight-one" }] } };
    if (operation === "projectProposalSave")
      return { proposalId: "new-proposal", version: 1 };
    return undefined;
  });
  const applyRef = { current: null as { open: () => void } | null };
  const view = () => ProjectProposalComposer({
    organizationId: "workspace", sourceId: "source-one", analysisVersionId: "version-one",
    insight: { id: "insight-one", title: "Test a smaller change", claim: "Keep it easy to test." },
    projects: [project], compactProjects: [project], suggestions: [], disabled: false, call, aiFirst: true, applyRef,
  });
  expect(render(view).find((node) => node.props["data-project-shortlist"] === true)?.props.hidden).toBeUndefined();
  applyRef.current!.open();
  const opened = render(view);
  expect(opened.find((node) => node.props["data-project-shortlist"] === true)?.props.hidden).toBeUndefined();
  const workspace = (nodes: Node[]) => nodes.find((node) => node.props.variant === "proposal-workspace")!;
  expect(workspace(opened).props.open).toBe(false);
  expect(call).not.toHaveBeenCalled();
  chooseDraft(opened, "One project");
  let editor = workspace(render(view));
  expect(editor.props.open).toBe(true);
  expect(editor.props.animateEntry).toBe(true);
  expect(elements(editor.props.children).some((node) => node.type === "textarea")).toBe(false);
  expect(elements(editor.props.children).some((node) => node.props.label === "Preparing proposal")).toBe(true);
  await vi.waitFor(() => {
    editor = workspace(render(view));
    expect(elements(editor.props.children).some((node) => node.props.proposal?.id === "new-proposal" && node.props.popup)).toBe(true);
  });
  expect(call.mock.calls.map(([operation]) => operation)).toEqual([
    "projectPlanningContext",
    "projectProposalSave",
  ]);
  editor.props.onOpenChange(false);
  const closed = render(view);
  expect(workspace(closed).props.open).toBe(false);
  expect(closed.find((node) => node.props["data-project-shortlist"] === true)?.props.hidden).toBeUndefined();
});

it("renders explicit action chips, proposal stage pills, vertical other projects, and inline workspace when requested", () => {
  const projects = [
    { id: "alpha", name: "Alpha" },
    { id: "beta", name: "Beta" },
    { id: "gamma", name: "Gamma" },
  ];
  const proposal = {
    id: "ready-plan",
    projectId: "alpha",
    projectName: "Alpha",
    title: "Tighten card affordances",
    version: 1,
    review: "unreviewed",
    disposition: "relevant",
    proposedChange: "Elevate cards",
    acceptanceCriteria: ["Hover and focus are visible"],
  };
  const onFocusProjects = vi.fn();
  const onWorkspaceOpenChange = vi.fn();
  const applyRef = { current: null as { open: () => void; openPrimary?: () => void } | null };
  const view = () => ProjectProposalComposer({
    organizationId: "org",
    sourceId: "source",
    analysisVersionId: "v1",
    insight: { id: "i", title: "Title", claim: "Claim" },
    projects,
    compactProjects: projects,
    existingProposals: [proposal],
    suggestions: [{ ...projects[1], topics: ["coding"] }],
    disabled: false,
    call: vi.fn(),
    aiFirst: true,
    inlineWorkspace: true,
    applyRef,
    onFocusProjects,
    onWorkspaceOpenChange,
  });
  const initial = render(view);
  expect(initial.some((node) => Array.isArray(node.props.children) && node.props.children.includes("Ready"))).toBe(true);
  expect(initial.some((node) => Array.isArray(node.props.children) && node.props.children.includes("Review"))).toBe(true);
  expect(initial.some((node) => node.props["data-other-projects-list"] === true)).toBe(true);
  expect(initial.some((node) => node.props["data-other-projects-popover"] === true)).toBe(false);
  applyRef.current!.open();
  expect(onFocusProjects).toHaveBeenCalledTimes(1);
  applyRef.current!.openPrimary?.();
  expect(onWorkspaceOpenChange).toHaveBeenCalledWith(true);
  const opened = render(view);
  expect(opened.some((node) => node.props["data-inline-proposal-workspace"] === true)).toBe(true);
});

it.each([false, true])(
  "does not let an older HTTP Trends read overwrite a live update or denial: denial=%s",
  async (denied) => {
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    let finish!: (value: any) => void;
    const call = vi.fn(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    render(() => TrendsDashboard({ organizationId: "org", call }));
    const cleanups = hooks.effects.splice(0).map((effect) => effect());
    const current = {
      enabled: true,
      sample: { posts: 7, maximumPosts: 12 },
      totals: {
        windowLikes: 1,
        windowSaves: 0,
        proposals: 7,
        windowProposals: 3,
        readyPlans: 2,
        prsOpen: 1,
        prsMerged: 0,
        windowPrs: 1,
        limited: false,
      },
      creators: [],
      categories: [],
      posts: [],
      windowStart: 0,
      windowEnd: 86400000,
    };
    hooks.live!(denied ? null : current);
    finish({
      ...current,
      sample: { ...current.sample, posts: 2 },
      totals: { ...current.totals, proposals: 2 },
    });
    await Promise.resolve();
    await Promise.resolve();
    const nodes = render(() =>
      TrendsDashboard({ organizationId: "org", call }),
    );
    expect(nodes.some((n) => n.props.title === "Save activity unavailable")).toBe(
      denied,
    );
    expect(
      nodes.some((n) => n.type === "strong" && n.props.children === "7"),
    ).toBe(!denied);
    for (const cleanup of cleanups)
      if (typeof cleanup === "function") cleanup();
  },
);

it("does not restore an older initial proposal snapshot after a live access denial", async () => {
  let finish!: (value: any) => void;
  const call = vi.fn(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  hooks.index = 0;
  useProposalWork("plan", true, call);
  const cleanups = hooks.effects.splice(0).map((effect) => effect());
  hooks.proposalLive!(null);
  finish({
    actorId: "actor",
    version: 4,
    discussionRevision: 0,
    current: true,
    messages: { isDone: true, page: [] },
    body: { disposition: "relevant" },
  });
  await Promise.resolve();
  await Promise.resolve();
  hooks.index = 0;
  const current = useProposalWork("plan", true, call);
  expect(current.snapshot).toBeNull();
  expect(current.error).toContain("access changed");
  for (const cleanup of cleanups) if (typeof cleanup === "function") cleanup();
});

it.each(["new", "queued", "failed", "finished"] as const)(
  "starts only the first unattempted proposal on open (%s)",
  async (state) => {
    let operation = state === "queued" || state === "failed" ? { kind: "generation", state } : null;
    const snapshot = () => ({
      actorId: "actor", version: 1, current: true, review: "unreviewed",
      generatedVersion: state === "finished" ? 1 : null, discussionRevision: 0,
      body: { disposition: "needs_context" },
      messages: { page: [], isDone: true },
      operation,
    });
    const call = vi.fn(async (name: string, _args: unknown) => {
      if (name === "proposalDiscussion") return snapshot();
      if (name === "proposalPlanQuote") return { version: 1, discussionRevision: 0, quoteId: "quote", maximumCredits: 3 };
      if (name === "proposalPlanStart") {
        operation = { kind: "generation", state: "queued" };
        return { operation };
      }
    });
    const storage = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() };
    const settle = async () => {
      hooks.index = 0;
      useProposalWork("first-plan-test", true, call, "web", storage, true, true, true);
      for (const effect of hooks.effects.splice(0)) effect();
      await Promise.resolve();
      await Promise.resolve();
    };
    for (let renderCount = 0; renderCount < 5; renderCount++) await settle();
    const launches = call.mock.calls.filter(([name]) => name === "proposalPlanStart");
    expect(launches).toEqual(state === "new" ? [
      ["proposalPlanStart", { proposalId: "first-plan-test", key: "first_plan_1_0", expectedVersion: 1, maximumCredits: 3, quoteId: "quote" }],
    ] : []);
  },
);
