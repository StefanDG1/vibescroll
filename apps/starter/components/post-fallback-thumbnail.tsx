"use client";

import { useId } from "react";

/**
 * Custom Carbon "Layered Insight Cards" fallback artwork for posts without a
 * native image or website OG preview. Adapts to Light and Dark themes via CSS
 * custom properties defined in carbon-app.css and frames cleanly in both 4:3
 * desktop and 3:4 mobile slots.
 */
export function PostFallbackThumbnail() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const bgId = `pft-bg-${uid}`;
  const glowId = `pft-glow-${uid}`;
  const shadowId = `pft-sh-${uid}`;

  return (
    <span className="library-post-art-thumb" data-fallback-artwork="layered-cards">
      <svg
        viewBox="0 0 180 240"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--thumb-art-bg-1)" />
            <stop offset="100%" stopColor="var(--thumb-art-bg-2)" />
          </linearGradient>
          <radialGradient id={glowId} cx="52%" cy="48%" r="54%">
            <stop
              offset="0%"
              stopColor="var(--thumb-art-glow)"
              stopOpacity="var(--thumb-art-glow-opacity)"
            />
            <stop offset="100%" stopColor="var(--thumb-art-glow)" stopOpacity="0" />
          </radialGradient>
          <filter id={shadowId} x="-28%" y="-28%" width="156%" height="156%">
            <feDropShadow
              dx="0"
              dy="7"
              stdDeviation="8"
              floodColor="var(--thumb-art-shadow)"
              floodOpacity="var(--thumb-art-shadow-opacity)"
            />
          </filter>
        </defs>

        <rect width="180" height="240" fill={`url(#${bgId})`} />
        <rect width="180" height="240" fill={`url(#${glowId})`} />

        {/* Back layered card */}
        <g transform="rotate(-7 90 120)">
          <rect
            x="45"
            y="72"
            width="88"
            height="98"
            rx="14"
            fill="var(--thumb-art-back-fill)"
            stroke="var(--thumb-art-back-stroke)"
            strokeWidth="1.2"
          />
        </g>

        {/* Front editorial card */}
        <g filter={`url(#${shadowId})`} transform="rotate(2.5 90 120)">
          <rect
            x="47"
            y="70"
            width="88"
            height="98"
            rx="14"
            fill="var(--thumb-art-front-fill)"
            stroke="var(--thumb-art-front-stroke)"
            strokeWidth="1.25"
          />
          {/* Subtle top inner highlight */}
          <line
            x1="61"
            y1="71.2"
            x2="121"
            y2="71.2"
            stroke="var(--thumb-art-highlight)"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* Cobalt headline accent bar */}
          <rect
            x="60"
            y="90"
            width="28"
            height="6"
            rx="3"
            fill="var(--thumb-art-accent)"
            opacity="0.92"
          />

          {/* Abstract content lines */}
          <rect
            x="60"
            y="106"
            width="58"
            height="5"
            rx="2.5"
            fill="var(--thumb-art-line)"
          />
          <rect
            x="60"
            y="118"
            width="50"
            height="5"
            rx="2.5"
            fill="var(--thumb-art-line)"
            opacity="0.78"
          />
          <rect
            x="60"
            y="130"
            width="36"
            height="5"
            rx="2.5"
            fill="var(--thumb-art-line)"
            opacity="0.58"
          />

          {/* Subtle bottom pill pair */}
          <rect
            x="60"
            y="146"
            width="20"
            height="7"
            rx="3.5"
            fill="var(--thumb-art-back-fill)"
            stroke="var(--thumb-art-back-stroke)"
            strokeWidth="0.9"
          />
          <rect
            x="84"
            y="146"
            width="16"
            height="7"
            rx="3.5"
            fill="var(--thumb-art-line)"
            opacity="0.35"
          />

          {/* Insight spark badge */}
          <circle
            cx="116"
            cy="93"
            r="9.5"
            fill="var(--thumb-art-spark-bg)"
            stroke="var(--thumb-art-back-stroke)"
            strokeWidth="0.9"
          />
          <path
            d="M116 87.2 L117.65 91.35 L121.8 93 L117.65 94.65 L116 98.8 L114.35 94.65 L110.2 93 L114.35 91.35 Z"
            fill="var(--thumb-art-spark)"
          />
        </g>
      </svg>
    </span>
  );
}
