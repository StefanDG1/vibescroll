"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useInterfaceMotion } from "./motion-preference";
import styles from "./home-post-slides.module.css";

type Card = { id: string; card: ReactNode; label?: string };
export type PostSlidesControl = { show: (index: number) => void };

export function HomePostSlides({
  children,
  insights,
  resources = [],
  requestedInsightId,
  onSlideChange,
  controlRef,
}: {
  children: ReactNode;
  insights: Card[];
  resources?: Card[];
  requestedInsightId?: string;
  onSlideChange?: (index: number, total: number) => void;
  controlRef?: Ref<PostSlidesControl>;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const pendingTarget = useRef<number | null>(null);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useId();
  const motion = useInterfaceMotion();
  const requestedIndex = requestedInsightId
    ? insights.findIndex((insight) => insight.id === requestedInsightId) + 1
    : 0;
  const [active, setActive] = useState(requestedIndex);
  const slides = [
    { id: "original", card: children, label: "Original post" },
    ...insights.map((insight, index) => ({
      ...insight,
      label: `Insight ${index + 1} of ${insights.length}`,
    })),
    ...resources,
  ];
  const multiple = slides.length > 1;
  const current = Math.min(slides.length - 1, Math.max(0, active));

  useEffect(() => {
    onSlideChange?.(current, slides.length);
  }, [current, slides.length, onSlideChange]);

  useEffect(() => {
    return () => {
      if (pendingTimer.current) clearTimeout(pendingTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!requestedIndex) return;
    const track = rail.current;
    const slide = track?.children.item(requestedIndex);
    if (!(slide instanceof HTMLElement) || !track) return;
    track.scrollTo({ left: track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: "instant" });
  }, [requestedIndex, requestedInsightId]);

  function show(index: number) {
    const nextIndex = Math.min(slides.length - 1, Math.max(0, index));
    const track = rail.current;
    const slide = track?.children.item(nextIndex);
    if (!(slide instanceof HTMLElement) || !track) return;
    pendingTarget.current = nextIndex;
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => {
      pendingTarget.current = null;
    }, 520);
    setActive(nextIndex);
    const left = track.scrollLeft + slide.getBoundingClientRect().left -
      track.getBoundingClientRect().left;
    track.scrollTo({ left, behavior: motion ? "smooth" : "instant" });
  }

  useImperativeHandle(controlRef, () => ({ show }));

  return (
    <section
      className={styles.gallery}
      data-post-carousel
      aria-label={resources.length ? "Post, insights and resources" : "Post and insights"}
    >
      <div
        id={id}
        className={styles.track}
        ref={rail}
        data-gallery-track
        data-multiple={multiple}
        onScroll={(event) => {
          const track = event.currentTarget;
          const trackLeft = track.getBoundingClientRect().left;
          if (!track.children[1]) return;
          const step = track.children[1].getBoundingClientRect().left -
            track.children[0].getBoundingClientRect().left;
          if (step <= 0) return;
          const distance = trackLeft - track.children[0].getBoundingClientRect().left;
          const observed = Math.min(slides.length - 1, Math.max(0, Math.round(distance / step)));
          if (pendingTarget.current !== null) {
            if (observed === pendingTarget.current) {
              pendingTarget.current = null;
              if (pendingTimer.current) clearTimeout(pendingTimer.current);
            }
            return;
          }
          setActive(observed);
        }}
      >
        {slides.map(({ id: slideId, card, label }, index) => (
          <section
            className={styles.slide}
            key={slideId}
            data-gallery-slide={index}
            aria-label={label}
            inert={current !== index}
          >
            {card}
          </section>
        ))}
      </div>
      {multiple && (
        <div className={styles.controls}>
          <button type="button" aria-label="Previous card" aria-controls={id} aria-disabled={current === 0}
            onClick={() => show(current - 1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className={styles.dots} aria-hidden="true">
            {slides.length <= 8 && slides.map(({ id: slideId }, index) => (
              <span key={slideId} data-current={index === current} />
            ))}
          </div>
          <output className={styles.position}>{current + 1} / {slides.length}</output>
          <button type="button" aria-label="Next card" aria-controls={id} aria-disabled={current === slides.length - 1}
            onClick={() => show(current + 1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
