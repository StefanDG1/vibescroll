import { afterEach, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement } from "react";
const hooks = vi.hoisted(() => ({
  values: [] as any[],
  index: 0,
  effects: [] as Array<{ fn: () => void; deps?: unknown[] }>,
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (fn: () => void, deps?: unknown[]) => {
    hooks.effects.push({ fn, deps });
  },
  useId: () => "synthetic-personal-control",
  useRef: (value: unknown) => {
    const index = hooks.index++;
    return (hooks.values[index] ??= { current: value });
  },
  useState: (value: unknown) => {
    const index = hooks.index++;
    if (!(index in hooks.values))
      hooks.values[index] =
        typeof value === "function" ? (value as () => unknown)() : value;
    return [
      hooks.values[index],
      (next: any) => {
        hooks.values[index] =
          typeof next === "function" ? next(hooks.values[index]) : next;
      },
    ];
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
import { CaptureForm } from "./components/console";
import { clipboardPostLink } from "./lib/clipboard-capture";
import { TaskRuntimePicker } from "./components/task-runtime-picker";
type Node = ReactElement<Record<string, any>>;
afterEach(() => {
  hooks.values = [];
  hooks.index = 0;
  hooks.effects = [];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("keeps one Save submit and makes the export import a separate mode", () => {
  const call = vi.fn();
  const props = { organizationId: "workspace", call, onDone: vi.fn() };
  let tree = CaptureForm(props);
  const controls = elements(tree);
  expect(controls.filter((node) => node.type === "button" && node.props.className === "primary")).toHaveLength(1);
  const open = controls.find((node) => node.props.children === "Import from an export");
  expect(open?.props.type).toBe("button");
  open?.props.onClick();
  hooks.index = 0;
  tree = CaptureForm(props);
  expect(elements(tree).some((node) => node.type === "input" && node.props.type === "file")).toBe(true);
  expect(elements(tree).some((node) => node.props.name === "url")).toBe(false);
  expect(call).not.toHaveBeenCalled();
});
it.each(
  ["work_cloud", "save_only", undefined, null].flatMap((preferredRoute) =>
    [true, false].map((available) => ({ preferredRoute, available })),
  ),
)(
  "uses configured Cloud with preference=$preferredRoute when ready=$available and never switches processing providers",
  async ({ preferredRoute, available }) => {
    const call = vi.fn(async () => ({
      sourceId: "saved-source",
      status: "waiting_for_cloud_setup",
    }));
    const done = vi.fn();
    const props = {
      organizationId: "workspace",
      preferredRoute,
      workCloud: {
        available,
        configured: true,
        grantId: "grant",
        grantVersion: 3,
      },
      personalEnabled: true,
      cloudEnabled: true,
      linkAnalysisEnabled: true,
      call,
      onDone: done,
    };
    vi.stubGlobal("crypto", { randomUUID: () => "synthetic-save" });
    vi.stubGlobal(
      "FormData",
      class {
        get(name: string) {
          return (
            {
              url: "https://www.instagram.com/reel/Example/",
            } as Record<string, string>
          )[name];
        }
      },
    );
    hooks.index = 0;
    const tree = CaptureForm(props);
    expect(
      elements(tree).some(
        (n) => n.props.type === "checkbox" && n.props.checked !== undefined,
      ),
    ).toBe(false);
    expect(elements(tree).some((n) => n.type === TaskRuntimePicker)).toBe(false);
    await tree.props.onSubmit({ preventDefault() {}, currentTarget: {} });
    if (available) {
      expect(call).toHaveBeenCalledExactlyOnceWith(
        "captureWorkCloud",
        expect.objectContaining({
          grantId: "grant",
          grantVersion: 3,
          title: "Imported video link",
          rightsAttested: true,
        }),
      );
    } else {
      expect(call).toHaveBeenCalledExactlyOnceWith("saveLink", expect.objectContaining({ url: "https://www.instagram.com/reel/Example/" }));
    }
    expect(done).not.toHaveBeenCalled();
    hooks.index = 0;
    expect(elements(CaptureForm(props)).some((n) => n.type === "output" && elements(n.props.children).some((n) => n.props.children === "Post saved"))).toBe(true);
  },
);
it.each([
  { preferredRoute: "cloud", expected: "cloud" },
  { preferredRoute: "work_cloud", expected: "work_cloud" },
  { preferredRoute: "save_only", expected: "work_cloud" },
])("preserves an explicit selected route: %j", (selection) => {
  const tree = CaptureForm({
    organizationId: "workspace",
    initialKind: "import",
    personalEnabled: true,
    cloudEnabled: true,
    workCloud: { available: true, configured: true },
    call: vi.fn(),
    onDone: vi.fn(),
    ...selection,
  });
  expect(
    elements(tree).find((node) => node.type === TaskRuntimePicker)!.props.value,
  ).toBe(selection.expected);
});
it("keeps one Save button and a clipboard action in single-post capture", () => {
  const tree = CaptureForm({
    organizationId: "workspace",
    call: vi.fn(),
    onDone: vi.fn(),
  });
  expect(
    elements(tree).some((node) => node.type === "input" && node.props.name === "url"),
  ).toBe(true);
  const importer = elements(tree).find((node) =>
    node.type === "button" && node.props.children === "Import saved links",
  );
  expect(importer).toBeUndefined();
  expect(elements(tree).some((n) => n.props["aria-label"] === "Paste post link")).toBe(true);
  expect(elements(tree).filter((n) => n.type === "button" && !n.props.type).map((n) => n.props.children)).toEqual(["Save"]);
  expect(
    elements(tree).some(
      (node) =>
        node.props.name === "title" ||
        node.props.name === "rights" ||
        node.type === "details" ||
        node.type === "select",
    ),
  ).toBe(false);
});

it("renders an editable link and one Save while capture options are pending", async () => {
  const call = vi.fn();
  const tree = CaptureForm({
    organizationId: "workspace",
    preparing: true,
    call,
    onDone: vi.fn(),
  });
  const nodes = elements(tree);
  expect(nodes.find((node) => node.props.name === "url")?.props.disabled).toBeUndefined();
  expect(nodes.find((node) => node.props.children === "Save")?.props.disabled).toBe(true);
  expect(nodes.some((node) => /synthetic demo source|title and preview|Use the original post link/i.test(
    typeof node.props.children === "string" ? node.props.children : "",
  ))).toBe(false);
  await tree.props.onSubmit({ preventDefault() {}, currentTarget: {} });
  expect(call).not.toHaveBeenCalled();
});

it("keeps a saved link when the existing Cloud monitor is unavailable", async () => {
  const call = vi.fn(async () => ({ sourceId: "saved-only", alreadySaved: false })),
    done = vi.fn();
  vi.stubGlobal("crypto", { randomUUID: () => "synthetic-save-only" });
  vi.stubGlobal(
    "FormData",
    class {
      get(name: string) {
        return name === "url"
          ? "https://www.instagram.com/reel/Example/"
          : null;
      }
    },
  );
  const props = {
    organizationId: "workspace",
    preferredRoute: "work_cloud",
    workCloud: { configured: true, available: false },
    call,
    onDone: done,
  };
  const tree = CaptureForm(props);
  await tree.props.onSubmit({
    preventDefault() {},
    currentTarget: {},
  });
  expect(call).toHaveBeenCalledExactlyOnceWith(
    "saveLink",
    expect.objectContaining({ url: "https://www.instagram.com/reel/Example/" }),
  );
  hooks.index = 0;
  elements(CaptureForm(props)).find((n) => n.props.children === "Open post")?.props.onClick();
  expect(done).toHaveBeenCalledExactlyOnceWith("saved-only");
});

it.each([true, false])("shows the correct confirmation for an automatic save, already saved=%s", async (alreadySaved) => {
  const done = vi.fn();
  const props = {
    organizationId: "workspace",
    preferredRoute: "work_cloud",
    workCloud: { configured: true, available: true, grantId: "grant", grantVersion: 3 },
    call: vi.fn(async () => ({ sourceId: "saved-source", alreadySaved, status: "preparing_evidence" })),
    onDone: done,
  };
  vi.stubGlobal("FormData", class {
    get(name: string) {
      return name === "url" ? "https://www.instagram.com/reel/Example/" : null;
    }
  });
  await CaptureForm(props).props.onSubmit({ preventDefault() {}, currentTarget: {} });
  hooks.index = 0;
  const confirmed = elements(CaptureForm(props));
  const output = confirmed.find((node) => node.type === "output");
  expect(elements(output).find((node) => node.type === "strong")?.props.children)
    .toBe(alreadySaved ? "Already saved" : "Post saved");
  expect(elements(output).some((node) => node.type === "p")).toBe(false);
  confirmed.find((node) => node.props.children === "Open post")?.props.onClick();
  expect(done).toHaveBeenCalledExactlyOnceWith("saved-source");
});

it("reads clipboard links directly on Save even when permissions.query is unsupported", async () => {
  const readText = vi.fn(async () => " https://www.instagram.com/reel/Example/?igsh=abc ");
  const query = vi.fn(async () => {
    throw new TypeError("clipboard-read not supported");
  });
  vi.stubGlobal("navigator", { clipboard: { readText }, permissions: { query } });
  expect(await clipboardPostLink(false)).toBe("https://www.instagram.com/reel/Example/");
  expect(query).not.toHaveBeenCalled();
  expect(readText).toHaveBeenCalledTimes(1);
  expect(await clipboardPostLink(true)).toBe("");
  expect(query).toHaveBeenCalledTimes(1);
});

it("auto-fills and submits a clipboard link once ready without focusing the input or sticking as a draft", () => {
  const requestSubmit = vi.fn();
  const focus = vi.fn();
  const blur = vi.fn();
  const onDraftChange = vi.fn();
  const input = { value: "", focus, blur };
  const form = { requestSubmit };
  vi.stubGlobal("document", { activeElement: input });
  const base = {
    organizationId: "workspace",
    preferredRoute: "work_cloud",
    workCloud: { configured: true, available: true, grantId: "grant", grantVersion: 3 },
    automaticClipboard: true,
    clipboardOffer: "https://www.instagram.com/reel/Example/",
    onDraftChange,
    call: vi.fn(),
    onDone: vi.fn(),
  };

  hooks.index = 0;
  hooks.effects = [];
  const preparingTree = CaptureForm({ ...base, preparing: true });
  preparingTree.props.ref.current = form;
  elements(preparingTree).find((node) => node.props.name === "url")!.props.ref.current = input;
  for (const effect of hooks.effects) effect.fn();
  expect(input.value).toBe("https://www.instagram.com/reel/Example/");
  expect(onDraftChange).not.toHaveBeenCalled();
  expect(requestSubmit).not.toHaveBeenCalled();
  expect(focus).not.toHaveBeenCalled();

  hooks.index = 0;
  hooks.effects = [];
  const readyTree = CaptureForm({ ...base, preparing: false });
  readyTree.props.ref.current = form;
  elements(readyTree).find((node) => node.props.name === "url")!.props.ref.current = input;
  for (const effect of hooks.effects) effect.fn();
  expect(blur).toHaveBeenCalledTimes(1);
  expect(requestSubmit).toHaveBeenCalledTimes(1);
  expect(focus).not.toHaveBeenCalled();
});

it("auto-submits on Paste without focusing the input, and only focuses on clipboard error", async () => {
  const requestSubmit = vi.fn();
  const focus = vi.fn();
  const blur = vi.fn();
  const onDraftChange = vi.fn();
  const input = { value: "", focus, blur };
  const form = { requestSubmit };
  vi.stubGlobal("document", { activeElement: input });
  vi.stubGlobal("navigator", {
    clipboard: {
      readText: vi
        .fn()
        .mockResolvedValueOnce("https://www.instagram.com/reel/Pasted/")
        .mockResolvedValueOnce("not a link"),
    },
  });
  const props = {
    organizationId: "workspace",
    preferredRoute: "work_cloud",
    workCloud: { configured: true, available: true, grantId: "grant", grantVersion: 3 },
    automaticClipboard: true,
    onDraftChange,
    call: vi.fn(),
    onDone: vi.fn(),
  };

  hooks.index = 0;
  hooks.effects = [];
  const tree = CaptureForm(props);
  tree.props.ref.current = form;
  elements(tree).find((node) => node.props.name === "url")!.props.ref.current = input;
  const paste = elements(tree).find((node) => node.props["aria-label"] === "Paste post link")!;

  await paste.props.onClick();
  expect(input.value).toBe("https://www.instagram.com/reel/Pasted/");
  expect(focus).not.toHaveBeenCalled();
  expect(blur).toHaveBeenCalledTimes(1);

  hooks.index = 0;
  hooks.effects = [];
  const updated = CaptureForm(props);
  updated.props.ref.current = form;
  elements(updated).find((node) => node.props.name === "url")!.props.ref.current = input;
  for (const effect of hooks.effects) effect.fn();
  expect(requestSubmit).toHaveBeenCalledTimes(1);

  await paste.props.onClick();
  expect(focus).toHaveBeenCalledTimes(1);
});

it("auto-submits and starts managed cloud analysis without a per-save credit checkbox", async () => {
  const requestSubmit = vi.fn();
  const input = { value: "", focus: vi.fn(), blur: vi.fn() };
  const form = { requestSubmit };
  const call = vi.fn(async (op: string) =>
    op === "saveLink"
      ? { sourceId: "managed-source", alreadySaved: false }
      : op === "preparedAnalysisQuote"
        ? { maximumCredits: 4, quoteHash: "managed-quote", generation: 0 }
        : { state: "queued" },
  );
  vi.stubGlobal("crypto", { randomUUID: () => "managed-key" });
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("FormData", class {
    get(name: string) {
      return name === "url" ? "https://www.instagram.com/reel/Managed/" : null;
    }
  });
  const props = {
    organizationId: "workspace",
    workCloud: { configured: true, available: false },
    preparedEnabled: true,
    managedPostDefaults: { enabled: true, model: "auto", maximumCredits: 11 },
    automaticClipboard: true,
    clipboardOffer: "https://www.instagram.com/reel/Managed/",
    call,
    onDone: vi.fn(),
  };

  hooks.index = 0;
  hooks.effects = [];
  const tree = CaptureForm(props);
  expect(elements(tree).some((node) => node.props.name === "cloudCredits")).toBe(false);
  tree.props.ref.current = form;
  elements(tree).find((node) => node.props.name === "url")!.props.ref.current = input;
  for (const effect of hooks.effects) effect.fn();
  expect(input.value).toBe("https://www.instagram.com/reel/Managed/");
  expect(requestSubmit).toHaveBeenCalledTimes(1);

  await tree.props.onSubmit({ preventDefault() {}, currentTarget: {} });
  expect(call.mock.calls).toEqual([
    ["saveLink", { organizationId: "workspace", key: "managed-key", url: "https://www.instagram.com/reel/Managed/" }],
    ["preparedAnalysisQuote", { sourceId: "managed-source", executor: "gateway" }],
    [
      "preparedAnalysisStart",
      {
        sourceId: "managed-source",
        executor: "gateway",
        key: "app-save-managed-source-0",
        quoteHash: "managed-quote",
        maximumCredits: 4,
      },
    ],
  ]);
  hooks.index = 0;
  const confirmed = elements(CaptureForm(props));
  expect(confirmed.some((node) => node.type === "strong" && node.props.children === "Post saved")).toBe(true);
});

it("still saves automatically when managed cloud credits are unavailable or no analysis route is active", async () => {
  const requestSubmit = vi.fn();
  const input = { value: "", focus: vi.fn(), blur: vi.fn() };
  const form = { requestSubmit };
  const call = vi.fn(async (op: string) =>
    op === "saveLink"
      ? { sourceId: "saved-without-credits", alreadySaved: false }
      : undefined,
  );
  vi.stubGlobal("crypto", { randomUUID: () => "no-credit-key" });
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("FormData", class {
    get(name: string) {
      return name === "url" ? "https://www.instagram.com/reel/NoCredits/" : null;
    }
  });
  const managedBlocked = {
    organizationId: "workspace",
    workCloud: { configured: true, available: false },
    preparedEnabled: true,
    managedPostDefaults: { enabled: true, model: "auto", maximumCredits: 11 },
    automaticClipboard: true,
    clipboardOffer: "https://www.instagram.com/reel/NoCredits/",
    call,
    onDone: vi.fn(),
  };

  hooks.index = 0;
  hooks.effects = [];
  const tree = CaptureForm(managedBlocked);
  tree.props.ref.current = form;
  elements(tree).find((node) => node.props.name === "url")!.props.ref.current = input;
  for (const effect of hooks.effects) effect.fn();
  expect(requestSubmit).toHaveBeenCalledTimes(1);

  await tree.props.onSubmit({ preventDefault() {}, currentTarget: {} });
  expect(call.mock.calls.map(([op]) => op)).toEqual(["saveLink", "preparedAnalysisQuote"]);
  hooks.index = 0;
  const confirmed = elements(CaptureForm(managedBlocked));
  expect(confirmed.some((node) => node.type === "strong" && node.props.children === "Post saved")).toBe(true);
  expect(confirmed.some((node) => node.type === "p" && node.props.children === "Analysis needs attention.")).toBe(true);

  hooks.values = [];
  hooks.index = 0;
  hooks.effects = [];
  const saveOnlySubmit = vi.fn();
  const saveOnlyInput = { value: "", focus: vi.fn(), blur: vi.fn() };
  const saveOnlyTree = CaptureForm({
    organizationId: "workspace",
    workCloud: { configured: true, available: false },
    automaticClipboard: true,
    clipboardOffer: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    call: vi.fn(),
    onDone: vi.fn(),
  });
  saveOnlyTree.props.ref.current = { requestSubmit: saveOnlySubmit };
  elements(saveOnlyTree).find((node) => node.props.name === "url")!.props.ref.current = saveOnlyInput;
  for (const effect of hooks.effects) effect.fn();
  expect(saveOnlyInput.value).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  expect(saveOnlySubmit).toHaveBeenCalledTimes(1);
});

function elements(value: any): Node[] {
  if (Array.isArray(value)) return value.flatMap(elements);
  if (!isValidElement(value)) return [];
  const node = value as Node;
  return [node, ...elements(node.props.children)];
}
