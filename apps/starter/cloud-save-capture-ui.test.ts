import { afterEach, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement } from "react";
const hooks = vi.hoisted(() => ({ values: [] as any[], index: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: () => {},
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
import { TaskRuntimePicker } from "./components/task-runtime-picker";
type Node = ReactElement<Record<string, any>>;
afterEach(() => {
  hooks.values = [];
  hooks.index = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it.each(
  ["work_cloud", undefined, null].flatMap((preferredRoute) =>
    [true, false].map((available) => ({ preferredRoute, available })),
  ),
)(
  "uses configured Cloud with preference=$preferredRoute only when ready=$available and never falls back",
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
    expect(
      elements(tree).find((n) => n.type === TaskRuntimePicker)!.props.value,
    ).toBe("work_cloud");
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
      expect(done).toHaveBeenCalledExactlyOnceWith("saved-source", true);
    } else {
      expect(call).not.toHaveBeenCalled();
      expect(done).not.toHaveBeenCalled();
    }
  },
);
it.each([
  { preferredRoute: "local", expected: "local" },
  { preferredRoute: "cloud", expected: "cloud" },
  { preferredRoute: "save_only", expected: undefined },
])("preserves an explicit selected route: %j", (selection) => {
  const tree = CaptureForm({
    organizationId: "workspace",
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
it("leads with a single post link and keeps importing as a secondary action", () => {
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
  expect(importer?.props.type).toBe("button");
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

it("allows an explicit Save only without starting Cloud or requiring its monitor setup", async () => {
  const call = vi.fn(async () => ({ sourceId: "saved-only", alreadySaved: false })),
    done = vi.fn(),
    close = vi.fn();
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
  const tree = CaptureForm({
    organizationId: "workspace",
    preferredRoute: "work_cloud",
    workCloud: { configured: true, available: false },
    call,
    onDone: done,
    onSetupNavigate: close,
  });
  const picker = elements(tree).find((n) => n.type === TaskRuntimePicker)!;
  picker.props.onSetupNavigate();
  expect(close).toHaveBeenCalledOnce();
  await tree.props.onSubmit({
    preventDefault() {},
    currentTarget: {},
    nativeEvent: { submitter: { getAttribute: () => "saveOnly" } },
  });
  expect(call).toHaveBeenCalledExactlyOnceWith(
    "saveLink",
    expect.objectContaining({ url: "https://www.instagram.com/reel/Example/" }),
  );
  expect(done).toHaveBeenCalledExactlyOnceWith("saved-only");
});

function elements(value: any): Node[] {
  if (Array.isArray(value)) return value.flatMap(elements);
  if (!isValidElement(value)) return [];
  const node = value as Node;
  return [node, ...elements(node.props.children)];
}
