"use client";

import { useEffect, useState, type RefObject } from "react";
import { findPostLinks } from "../../../packages/sources/post-resources";

export type ClientWebsitePreview = {
  url: string;
  hostname: string;
  title: string | null;
  description: string | null;
  siteName: string | null;
  imageUrl: string | null;
  faviconUrl: string | null;
};

const SOCIAL_HOSTS = new Set([
  "x.com",
  "twitter.com",
  "mobile.twitter.com",
  "t.co",
  "instagram.com",
  "tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
  "youtube.com",
  "youtu.be",
  "facebook.com",
  "fb.watch",
  "m.facebook.com",
]);

function isPreviewableExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (
      !host.includes(".") ||
      SOCIAL_HOSTS.has(host) ||
      host.endsWith(".tiktok.com")
    ) {
      return null;
    }
    parsed.hash = "";
    return parsed.href;
  } catch {
    return null;
  }
}

/** Find the primary non-social external website/repository URL referenced by a post. */
export function extractPostExternalUrl(post: {
  url?: string | null;
  canonical?: string | null;
  summary?: string | null;
  originalText?: string | null;
  preparedService?: { post?: { text?: string | null } } | null;
  orderedMedia?: { post?: { caption?: string | null } } | null;
  acquisition?: { description?: string | null } | null;
}): string | null {
  const direct =
    isPreviewableExternalUrl(post.url) ??
    isPreviewableExternalUrl(post.canonical);
  if (direct) return direct;

  const texts = [
    post.preparedService?.post?.text,
    post.orderedMedia?.post?.caption,
    post.originalText,
    post.acquisition?.description,
    post.summary,
  ];
  for (const text of texts) {
    if (!text) continue;
    for (const link of findPostLinks(text)) {
      const candidate = isPreviewableExternalUrl(link.url);
      if (candidate) return candidate;
    }
  }
  return null;
}

const resolvedCache = new Map<string, ClientWebsitePreview | null>();
const inflightRequests = new Map<string, Promise<ClientWebsitePreview | null>>();

function requestWebsitePreview(
  url: string,
): Promise<ClientWebsitePreview | null> {
  if (resolvedCache.has(url)) {
    return Promise.resolve(resolvedCache.get(url) ?? null);
  }
  const existing = inflightRequests.get(url);
  if (existing) return existing;

  const task = fetch(`/api/link-preview?url=${encodeURIComponent(url)}`, {
    credentials: "same-origin",
  })
    .then(async (response) => {
      if (!response.ok) return null;
      const data = (await response.json()) as {
        preview?: ClientWebsitePreview | null;
      };
      return data.preview ?? null;
    })
    .catch(() => null)
    .then((preview) => {
      resolvedCache.set(url, preview);
      inflightRequests.delete(url);
      return preview;
    });

  inflightRequests.set(url, task);
  return task;
}

export function useWebsitePreview(
  rawUrl: string | null | undefined,
  {
    enabled = true,
    observeRef,
  }: {
    enabled?: boolean;
    observeRef?: RefObject<Element | null>;
  } = {},
): ClientWebsitePreview | null {
  const normalizedUrl = enabled ? isPreviewableExternalUrl(rawUrl) : null;
  const [visible, setVisible] = useState(!observeRef);
  const [state, setState] = useState<{
    url: string | null;
    preview: ClientWebsitePreview | null;
  }>(() => ({
    url: normalizedUrl,
    preview: normalizedUrl ? (resolvedCache.get(normalizedUrl) ?? null) : null,
  }));

  useEffect(() => {
    if (!observeRef || visible || !normalizedUrl) return;
    const node = observeRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      // oxlint-disable-next-line react/set-state-in-effect -- Reveal immediately when IntersectionObserver is unavailable.
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "220px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [observeRef, visible, normalizedUrl]);

  useEffect(() => {
    if (!normalizedUrl || !visible) return;
    if (resolvedCache.has(normalizedUrl)) {
      const cached = resolvedCache.get(normalizedUrl) ?? null;
      // oxlint-disable-next-line react/set-state-in-effect -- Sync cached preview for the current URL without issuing a duplicate fetch.
      setState({ url: normalizedUrl, preview: cached });
      return;
    }
    let cancelled = false;
    void requestWebsitePreview(normalizedUrl).then((preview) => {
      if (!cancelled) setState({ url: normalizedUrl, preview });
    });
    return () => {
      cancelled = true;
    };
  }, [normalizedUrl, visible]);

  return state.url === normalizedUrl ? state.preview : null;
}
