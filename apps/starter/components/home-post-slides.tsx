"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useInterfaceMotion } from "./motion-preference";
import styles from "./home-post-slides.module.css";

type Card = { id: string; card: ReactNode; label?: string };

export function HomePostSlides({ children, insights, resources = [], requestedInsightId }: {
  children: ReactNode;
  insights: Card[];
  resources?: Card[];
  requestedInsightId?: string;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const id = useId();
  const motion = useInterfaceMotion();
  const [active, setActive] = useState(0);
  const slides = [
    { id: "original", card: children, label: "Original post" },
    ...insights.map((insight, index) => ({
      ...insight,
      label: `Insight ${index + 1} of ${insights.length}`,
    })),
    ...resources,
  ];
  const multiple = slides.length > 1;

  const requestedIndex = requestedInsightId
    ? insights.findIndex((insight) => insight.id === requestedInsightId) + 1
    : 0;
  useEffect(() => {
    if (!requestedIndex) return;
    const track = rail.current;
    const slide = track?.children.item(requestedIndex);
    if (!(slide instanceof HTMLElement) || !track) return;
    track.scrollTo({ left: track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: "instant" });
  }, [requestedIndex, requestedInsightId]);

  function show(index: number) {
    const track = rail.current;
    const slide = track?.children.item(index);
    if (!(slide instanceof HTMLElement) || !track) return;
    const left = track.scrollLeft + slide.getBoundingClientRect().left -
      track.getBoundingClientRect().left;
    track.scrollTo({ left, behavior: motion ? "smooth" : "instant" });
  }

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
          const distance = trackLeft - track.children[0].getBoundingClientRect().left;
          setActive(Math.min(slides.length - 1, Math.max(0, Math.round(distance / step))));
        }}
      >
        {slides.map(({ id: slideId, card, label }, index) => (
          <section
            className={styles.slide}
            key={slideId}
            data-gallery-slide={index}
            aria-label={label}
            inert={active !== index}
          >
            {card}
          </section>
        ))}
      </div>
      {multiple && (
        <div className={styles.controls}>
          <button type="button" aria-label="Previous card" aria-controls={id} aria-disabled={active === 0}
            onClick={() => show(active - 1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className={styles.dots} aria-hidden="true">
            {slides.length <= 8 && slides.map(({ id: slideId }, index) => (
              <span key={slideId} data-current={index === active} />
            ))}
          </div>
          <output className={styles.position}>{active + 1} / {slides.length}</output>
          <button type="button" aria-label="Next card" aria-controls={id} aria-disabled={active === slides.length - 1}
            onClick={() => show(active + 1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
