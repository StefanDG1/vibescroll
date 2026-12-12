"use client";

import { useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Play,
} from "lucide-react";
import type { PostSlide } from "../lib/home-feed";
import { detectPlatformFromUrl } from "../lib/platform";
import { PlatformIcon } from "./platform-icon";
import styles from "./post-source-media.module.css";

export function PostOriginals({
  urls,
  showLabels = false,
}: {
  urls: string[];
  showLabels?: boolean;
}) {
  const originals = [...new Set(urls)].flatMap((href) => {
    try {
      const url = new URL(href);
      if (url.protocol === "https:" && !url.username && !url.password)
        return [url];
    } catch {
      // Legacy entries may lack a browser-safe original URL.
    }
    return [];
  });
  if (!originals.length) return null;
  return (
    <span className={styles.originals}>
      {originals.map((url) => {
        const platform = detectPlatformFromUrl(url);
        const accessibleLabel = `Open original on ${platform.label}`;
        return (
          <a
            key={url.href}
            className={
              showLabels
                ? `${styles.original} ${styles.labeledOriginal}`
                : styles.original
            }
            href={url.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={accessibleLabel}
            title={accessibleLabel}
            data-platform={platform.kind}
          >
            {showLabels ? (
              <>
                <PlatformIcon kind={platform.kind} size={14} />
                <span>
                  {platform.kind === "web"
                    ? "Original"
                    : `Original on ${platform.label}`}
                </span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </>
            ) : (
              <PlatformIcon kind={platform.kind} size={17} />
            )}
          </a>
        );
      })}
    </span>
  );
}

export function PostMediaCarousel({
  slides,
  original,
}: {
  slides: PostSlide[];
  original?: string | null;
}) {
  const [visible, setVisible] = useState(0);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const position = Math.min(visible, slides.length - 1);
  const slide = slides[position];
  if (!slide) return null;
  const step = (delta: number) =>
    setVisible((current) =>
      Math.max(0, Math.min(slides.length - 1, current + delta)),
    );
  return (
    <div
      className={styles.carousel}
      data-post-carousel
      data-portrait={slides[0]?.portrait || undefined}
      onPointerDown={(event) => {
        if (
          event.pointerType !== "touch" ||
          !event.isPrimary ||
          (event.target as Element).closest("button,a")
        )
          return;
        gesture.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const start = gesture.current;
        gesture.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
          step(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => {
        gesture.current = null;
      }}
    >
      {/* The authorization-checked evidence endpoint must receive the browser's credentials. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        draggable={false}
        src={`/api/evidence/${encodeURIComponent(slide.id)}?inline=true`}
        alt={
          slide.kind === "image"
            ? `Original image ${slide.index + 1}`
            : `Video preview ${slide.index + 1}`
        }
      />
      {slide.kind === "video" && original && (
        <a
          className={styles.originalVideo}
          href={original}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Play size={15} aria-hidden="true" /> Play original{" "}
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      )}
      {slides.length > 1 && (
        <div className={styles.controls}>
          <button
            type="button"
            aria-label="Previous slide"
            disabled={position === 0}
            onClick={() => step(-1)}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <output aria-live="polite">
            {position + 1} / {slides.length}
          </output>
          <button
            type="button"
            aria-label="Next slide"
            disabled={position === slides.length - 1}
            onClick={() => step(1)}
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export function OriginalCaption({ caption }: { caption: string }) {
  if (!caption) return null;
  return caption.length <= 180 ? (
    <p className={styles.caption}>{caption}</p>
  ) : (
    <details className={styles.caption}>
      <summary>Original caption</summary>
      <p>{caption}</p>
    </details>
  );
}
