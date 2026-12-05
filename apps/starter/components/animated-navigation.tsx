"use client";

import type { ComponentPropsWithoutRef, MouseEvent } from "react";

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

function animatePress(event: MouseEvent<HTMLElement>) {
  if (
    event.detail === 0 ||
    document.documentElement.dataset.motion === "off" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) return;
  const control = (event.target as Element).closest("button:not(:disabled), a[href]");
  const icon = control?.querySelector("[data-navigation-icon], .account-avatar");
  if (!icon || !event.currentTarget.contains(control)) return;
  presses.get(icon)?.cancel();
  presses.set(icon, icon.animate(
    icon.getAttribute("data-navigation-icon") === "save" ? turn : nod,
    { duration: 200, easing: "ease-out" },
  ));
}

export function AnimatedNavigation(props: ComponentPropsWithoutRef<"nav">) {
  return <nav {...props} onClickCapture={animatePress} />;
}
