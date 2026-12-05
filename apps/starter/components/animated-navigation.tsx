"use client";

import { useRef, type ComponentPropsWithoutRef, type MouseEvent, type PointerEvent } from "react";

const presses = new WeakMap<Element, Animation>();
const nod = [
  { transform: "none", offset: 0 },
  { transform: "translateY(-1px) rotate(-8deg) scale(0.9)", offset: 0.45 },
  { transform: "none", offset: 1 },
];
const turn = [
  { transform: "none" },
  { transform: "rotate(90deg)" },
];

function controlFor(event: MouseEvent<HTMLElement>) {
  const control = (event.target as Element).closest("button:not(:disabled), a[href]");
  return event.currentTarget.contains(control) ? control : null;
}

function animatePress(control: Element | null) {
  if (
    !control ||
    document.documentElement.dataset.motion === "off" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) return;
  const icon = control.querySelector("[data-navigation-icon], .account-avatar");
  if (!icon) return;
  presses.get(icon)?.cancel();
  presses.set(icon, icon.animate(
    icon.getAttribute("data-navigation-icon") === "save" ? turn : nod,
    { duration: 200, easing: "ease-out" },
  ));
}

export function AnimatedNavigation(props: ComponentPropsWithoutRef<"nav">) {
  const touchControl = useRef<Element | null>(null);

  function startTouch(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary) return;
    touchControl.current =
      event.pointerType === "touch" && event.button === 0 ? controlFor(event) : null;
    animatePress(touchControl.current);
  }

  function click(event: MouseEvent<HTMLElement>) {
    const alreadyAnimated = touchControl.current;
    touchControl.current = null;
    if (event.detail === 0) return;
    const control = controlFor(event);
    if (control !== alreadyAnimated) animatePress(control);
  }

  return (
    <nav
      {...props}
      onPointerDownCapture={startTouch}
      onPointerCancelCapture={() => { touchControl.current = null; }}
      onClickCapture={click}
    />
  );
}
