"use client";

import { useId } from "react";
import { FileText, Globe, Video } from "lucide-react";
import type { PlatformKind } from "../lib/platform";

const TIKTOK_NOTE_PATH =
  "M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z";

export function PlatformIcon({
  kind,
  size = 16,
  className,
}: {
  kind: PlatformKind;
  size?: number;
  className?: string;
}) {
  const uid = useId();
  const baseProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    className,
    "aria-hidden": true as const,
    "data-platform-icon": kind,
  };

  switch (kind) {
    case "instagram": {
      const gradId = `vs-ig-${uid.replace(/:/g, "")}`;
      return (
        <svg {...baseProps}>
          <defs>
            <radialGradient id={gradId} cx="0.28" cy="1.05" r="1.25">
              <stop offset="0%" stopColor="#FDF497" />
              <stop offset="12%" stopColor="#FDF497" />
              <stop offset="42%" stopColor="#FD5949" />
              <stop offset="68%" stopColor="#D6249F" />
              <stop offset="100%" stopColor="#285AEB" />
            </radialGradient>
          </defs>
          <rect
            x="1.5"
            y="1.5"
            width="21"
            height="21"
            rx="5.5"
            fill={`url(#${gradId})`}
          />
          <rect
            x="5.35"
            y="5.35"
            width="13.3"
            height="13.3"
            rx="3.65"
            stroke="#FFFFFF"
            strokeWidth="1.85"
          />
          <circle
            cx="12"
            cy="12"
            r="3.15"
            stroke="#FFFFFF"
            strokeWidth="1.85"
          />
          <circle cx="15.8" cy="8.2" r="1.05" fill="#FFFFFF" />
        </svg>
      );
    }

    case "tiktok":
      return (
        <svg {...baseProps}>
          <path
            d={TIKTOK_NOTE_PATH}
            fill="#25F4EE"
            transform="translate(-0.85 -0.7)"
          />
          <path
            d={TIKTOK_NOTE_PATH}
            fill="#FE2C55"
            transform="translate(0.85 0.7)"
          />
          <path d={TIKTOK_NOTE_PATH} fill="currentColor" />
        </svg>
      );

    case "youtube":
      return (
        <svg {...baseProps}>
          <path
            fill="#FF0000"
            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
          />
          <path
            fill="#FFFFFF"
            d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z"
          />
        </svg>
      );

    case "x":
      return (
        <svg {...baseProps}>
          <path
            fill="currentColor"
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
          />
        </svg>
      );

    case "reddit":
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="11" fill="#FF4500" />
          <path
            d="M12 9.6 13.1 6.2l2.45.55"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16.55" cy="6.9" r="1.25" fill="#FFFFFF" />
          <circle cx="6.25" cy="12.2" r="1.65" fill="#FFFFFF" />
          <circle cx="17.75" cy="12.2" r="1.65" fill="#FFFFFF" />
          <ellipse cx="12" cy="13.7" rx="5.85" ry="4.35" fill="#FFFFFF" />
          <circle cx="9.85" cy="13.15" r="1.05" fill="#FF4500" />
          <circle cx="14.15" cy="13.15" r="1.05" fill="#FF4500" />
          <path
            d="M9.75 15.65c.62.55 1.4.82 2.25.82s1.63-.27 2.25-.82"
            stroke="#FF4500"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      );

    case "linkedin":
      return (
        <svg {...baseProps}>
          <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="#0A66C2" />
          <circle cx="7.1" cy="7.1" r="1.45" fill="#FFFFFF" />
          <rect x="5.8" y="9.8" width="2.6" height="8.5" rx="0.4" fill="#FFFFFF" />
          <path
            fill="#FFFFFF"
            d="M10.4 9.8h2.5v1.2h.04c.38-.7 1.3-1.45 2.66-1.45 2.85 0 3.4 1.85 3.4 4.25v4.5h-2.6v-4c0-.95-.02-2.2-1.35-2.2-1.35 0-1.56 1.05-1.56 2.12v4.08h-2.6z"
          />
        </svg>
      );

    case "facebook":
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="11" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M15.12 12.8l.46-2.95h-2.83V7.93c0-.81.4-1.6 1.67-1.6h1.3V3.82s-1.17-.2-2.3-.2c-2.34 0-3.88 1.42-3.88 4v2.23H6.95v2.95h2.59v7.15a10.4 10.4 0 0 0 3.21 0V12.8h2.37z"
          />
        </svg>
      );

    case "vimeo":
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="11" fill="#1AB7EA" />
          <path
            fill="#FFFFFF"
            d="M18.2 9.4c-.06 1.24-.92 2.94-2.6 5.1-1.73 2.24-3.2 3.36-4.4 3.36-.75 0-1.38-.69-1.9-2.08l-1.04-3.8c-.38-1.39-.8-2.08-1.24-2.08-.1 0-.44.2-1.02.61L5.4 9.72c.64-.56 1.28-1.13 1.9-1.69.86-.74 1.5-1.13 1.93-1.17 1.01-.1 1.64.6 1.88 2.08.25 1.6.43 2.59.52 2.98.29 1.32.61 1.97.96 1.97.27 0 .68-.43 1.23-1.29.55-.86.84-1.52.88-1.97.08-.75-.22-1.12-.88-1.12-.31 0-.64.07-.98.22.65-2.13 1.89-3.17 3.72-3.11 1.36.04 2 .92 1.64 2.78z"
          />
        </svg>
      );

    case "threads":
      return (
        <svg {...baseProps}>
          <path
            fill="currentColor"
            d="M16.72 11.17c-.08-.04-.16-.08-.24-.11-.14-2.65-1.58-4.17-4-4.19h-.04c-1.44 0-2.64.62-3.39 1.73l1.42.98c.59-.9 1.52-1.09 2.2-1.09h.03c.79.01 1.39.24 1.78.69.29.33.48.78.57 1.36-.72-.12-1.5-.16-2.34-.11-2.35.14-3.86 1.51-3.76 3.41.05.97.53 1.8 1.36 2.34.7.46 1.6.68 2.54.63 1.24-.07 2.21-.54 2.89-1.41.52-.66.85-1.52.99-2.59.6.36 1.04.84 1.28 1.41.42.98.44 2.58-.86 3.88-1.15 1.15-2.53 1.65-4.62 1.66-2.32-.02-4.08-.76-5.22-2.21-1.07-1.35-1.62-3.27-1.65-5.71.03-2.44.58-4.36 1.65-5.71 1.14-1.45 2.9-2.19 5.22-2.21 2.34.02 4.12.77 5.29 2.23.58.72 1.01 1.62 1.3 2.67l1.66-.44c-.35-1.3-.89-2.42-1.63-3.33-1.51-1.88-3.74-2.85-6.61-2.87h-.02c-2.86.02-5.06.99-6.55 2.88C4.07 6.72 3.37 9.01 3.34 11.98v.04c.03 2.97.73 5.26 2.09 6.97 1.49 1.89 3.69 2.86 6.55 2.88h.02c2.53-.02 4.33-.68 5.82-2.17 1.93-1.93 1.87-4.34 1.24-5.82-.45-1.05-1.31-1.91-2.34-2.71zm-3.98 3.92c-1.04.06-2.12-.41-2.17-1.41-.04-.74.53-1.57 2.22-1.67.2-.01.4-.02.59-.02.63 0 1.22.06 1.76.18-.2 2.49-1.37 2.86-2.4 2.92z"
          />
        </svg>
      );

    case "bluesky":
      return (
        <svg {...baseProps}>
          <path
            fill="#0085FF"
            d="M5.77 4.29C8.29 6.18 11 10.02 12 12.08c1-2.06 3.71-5.9 6.23-7.79 1.81-1.36 4.74-2.41 4.74.93 0 .67-.38 5.61-.61 6.41-.78 2.79-3.64 3.5-6.18 3.07 4.44.76 5.57 3.26 3.13 5.76-4.63 4.75-6.66-1.19-7.18-2.71-.09-.28-.14-.41-.13-.41s-.04.13-.13.41c-.52 1.52-2.55 7.46-7.18 2.71-2.44-2.5-1.31-5 3.13-5.76-2.54.43-5.4-.28-6.18-3.07-.23-.8-.61-5.74-.61-6.41 0-3.34 2.93-2.29 4.74-.93z"
          />
        </svg>
      );

    case "github":
      return (
        <svg {...baseProps}>
          <path
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.65 3.01 8.59 7.18 9.98.53.1.72-.23.72-.5 0-.25-.01-1.08-.01-1.96-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.95-.65.07-.64.07-.64 1.05.07 1.61 1.08 1.61 1.08.94 1.6 2.46 1.14 3.06.87.1-.68.37-1.14.67-1.4-2.33-.26-4.78-1.17-4.78-5.19 0-1.15.41-2.08 1.08-2.82-.11-.27-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10.1 10.1 0 0 1 5.26 0c2.01-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.51.1 2.78.67.74 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.71.97.71 1.95 0 1.41-.01 2.55-.01 2.9 0 .28.19.61.73.5A10.51 10.51 0 0 0 22.5 12C22.5 6.2 17.8 1.5 12 1.5z"
          />
        </svg>
      );

    case "text":
      return (
        <FileText
          size={size}
          className={className}
          aria-hidden="true"
          data-platform-icon="text"
        />
      );

    case "video":
      return (
        <Video
          size={size}
          className={className}
          aria-hidden="true"
          data-platform-icon="video"
        />
      );

    default:
      return (
        <Globe
          size={size}
          className={className}
          aria-hidden="true"
          data-platform-icon="web"
        />
      );
  }
}
