import { expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SettingsPanel } from "./components/settings-panel";
import { useDialogBackdrop } from "./lib/use-dialog-backdrop";

it("keeps settings contents unmounted until opening, while exposing a named trigger", () => {
  const props = {
    title: "Post settings",
    triggerLabel: "Post settings",
    children: "Retained source transcript",
  };
  const closed = renderToStaticMarkup(createElement(SettingsPanel, props));
  expect(closed).toContain('aria-label="Post settings"');
  expect(closed).toContain("<dialog");
  expect(closed).not.toContain("Retained source transcript");
  const opened = renderToStaticMarkup(
    createElement(SettingsPanel, { ...props, open: true }),
  );
  expect(opened).toContain("Retained source transcript");
});

it("dismisses only a primary click that starts and ends on the backdrop", () => {
  const dismiss = vi.fn();
  let handlers!: ReturnType<typeof useDialogBackdrop>;
  function Probe() {
    // oxlint-disable-next-line react/globals -- Capture the hook's handlers in the server-rendered test fixture.
    handlers = useDialogBackdrop(dismiss);
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  const dialog = {
    getBoundingClientRect: () => ({ left: 100, top: 100, right: 300, bottom: 300 }),
  };
  function pointer(x: number, overrides = {}) {
    return {
      target: dialog, currentTarget: dialog, clientX: x, clientY: 150,
      button: 0, pointerId: 1, isPrimary: true, detail: 1, ...overrides,
    } as unknown as Parameters<typeof handlers.onPointerDown>[0];
  }

  handlers.onPointerDown(pointer(140));
  handlers.onClick(pointer(90));
  handlers.onPointerDown(pointer(90));
  handlers.onClick(pointer(140));
  handlers.onPointerDown(pointer(90));
  handlers.onPointerCancel(pointer(90));
  handlers.onClick(pointer(90));
  handlers.onPointerDown(pointer(90, { button: 2 }));
  handlers.onClick(pointer(90));
  handlers.onPointerDown(pointer(90, { target: {} }));
  handlers.onClick(pointer(90));
  expect(dismiss).not.toHaveBeenCalled();

  handlers.onPointerDown(pointer(90));
  handlers.onClick(pointer(90));
  handlers.onClick(pointer(90));
  expect(dismiss).toHaveBeenCalledOnce();
});
