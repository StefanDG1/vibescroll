"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

const refreshDistance = 84;
const directionThreshold = 8;
const topTolerance = 16;

export function canScrollInside(target: Element, boundary: Element, direction: number) {
  for (let inner: Element | null = target; inner && inner !== boundary; inner = inner.parentElement) {
    if (!(inner instanceof HTMLElement) || inner.scrollHeight <= inner.clientHeight + 1 ||
      !/^(auto|scroll|overlay)$/.test(getComputedStyle(inner).overflowY)) continue;
    if (direction < 0 ? inner.scrollTop > 1 : inner.scrollTop + inner.clientHeight < inner.scrollHeight - 1)
      return true;
  }
  return false;
}

export function useHomePullRefresh(
  viewport: RefObject<HTMLElement | null>,
  enabled: boolean,
  refresh: () => void,
) {
  const requestRefresh = useEffectEvent(refresh);
  useEffect(() => {
    const element = viewport.current;
    if (!enabled || !element || typeof element.addEventListener !== "function") return;
    const feed = element;
    let start: { identifier: number; x: number; y: number; target: Element } | undefined;
    let distance = 0;
    let pulling = false;

    function reset() {
      start = undefined;
      distance = 0;
      pulling = false;
      delete feed.dataset.pull;
      feed.style.removeProperty("--feed-pull-offset");
      feed.style.removeProperty("--feed-pull-progress");
    }

    function begin(event: TouchEvent) {
      reset();
      if (feed.scrollTop > topTolerance || event.touches.length !== 1 ||
        !(event.target instanceof Element) ||
        event.target.closest("input, textarea, select, [contenteditable], dialog, video[controls]")) return;
      const touch = event.touches[0];
      start = { identifier: touch.identifier, x: touch.clientX, y: touch.clientY, target: event.target };
    }

    function move(event: TouchEvent) {
      if (!start) return;
      const touch = event.touches[0];
      if (event.touches.length !== 1 || touch.identifier !== start.identifier || !event.cancelable) {
        reset();
        return;
      }
      const x = Math.abs(touch.clientX - start.x);
      const y = touch.clientY - start.y;
      if (!pulling) {
        if (x + Math.abs(y) < directionThreshold) return;
        if (y <= x * 1.25 || feed.scrollTop > topTolerance || canScrollInside(start.target, feed, -1)) {
          reset();
          return;
        }
        pulling = true;
      }
      event.preventDefault();
      distance = Math.max(0, y);
      const progress = Math.min(1, distance / refreshDistance);
      const offset = Math.min(72, distance * .52 + Math.min(0, refreshDistance - distance) * .34);
      feed.style.setProperty("--feed-pull-offset", `${offset}px`);
      feed.style.setProperty("--feed-pull-progress", `${progress}turn`);
      feed.dataset.pull = progress === 1 ? "ready" : "dragging";
    }

    function end() {
      const shouldRefresh = pulling && distance >= refreshDistance;
      reset();
      if (shouldRefresh) requestRefresh();
    }

    feed.addEventListener("touchstart", begin, { passive: true });
    feed.addEventListener("touchmove", move, { passive: false });
    feed.addEventListener("touchend", end, { passive: true });
    feed.addEventListener("touchcancel", reset, { passive: true });
    return () => {
      feed.removeEventListener("touchstart", begin);
      feed.removeEventListener("touchmove", move);
      feed.removeEventListener("touchend", end);
      feed.removeEventListener("touchcancel", reset);
      reset();
    };
  }, [enabled, viewport]);
}
