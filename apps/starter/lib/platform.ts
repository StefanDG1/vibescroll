export type PlatformKind =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "x"
  | "reddit"
  | "linkedin"
  | "facebook"
  | "vimeo"
  | "threads"
  | "bluesky"
  | "github"
  | "web"
  | "text"
  | "video";

export type DetectedPlatform = {
  label: string;
  kind: PlatformKind;
  url: URL | null;
};

export function safeOriginalUrl(raw?: string | null): URL | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed;
    }
  } catch {
    // Ignore non-URL canonical identifiers like text:...
  }
  return null;
}

export function detectPlatformFromUrl(url: URL): {
  label: string;
  kind: PlatformKind;
  url: URL;
} {
  const host = url.hostname.toLowerCase().replace(/^(?:www|m|mobile)\./, "");
  if (host === "instagram.com" || host === "instagr.am") {
    return { label: "Instagram", kind: "instagram", url };
  }
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    return { label: "TikTok", kind: "tiktok", url };
  }
  if (host === "youtube.com" || host === "youtu.be" || host === "music.youtube.com") {
    return { label: "YouTube", kind: "youtube", url };
  }
  if (host === "x.com" || host === "twitter.com") {
    return { label: "X", kind: "x", url };
  }
  if (host === "github.com") {
    return { label: "GitHub", kind: "github", url };
  }
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    return { label: "LinkedIn", kind: "linkedin", url };
  }
  if (host === "reddit.com" || host === "old.reddit.com" || host === "redd.it") {
    return { label: "Reddit", kind: "reddit", url };
  }
  if (host === "facebook.com" || host === "fb.watch" || host === "fb.com") {
    return { label: "Facebook", kind: "facebook", url };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    return { label: "Vimeo", kind: "vimeo", url };
  }
  if (host === "threads.net" || host === "threads.com") {
    return { label: "Threads", kind: "threads", url };
  }
  if (host === "bsky.app") {
    return { label: "Bluesky", kind: "bluesky", url };
  }
  return { label: host, kind: "web", url };
}

export function detectPostPlatform(post: {
  url?: string | null;
  canonical?: string | null;
  kind?: string;
}): DetectedPlatform | null {
  const url = safeOriginalUrl(post.url) ?? safeOriginalUrl(post.canonical);
  if (url) {
    return detectPlatformFromUrl(url);
  }
  if (post.kind === "text") {
    return { label: "Text note", kind: "text", url: null };
  }
  if (post.kind === "upload") {
    return { label: "Video upload", kind: "video", url: null };
  }
  return null;
}

export function detectUrlPlatform(raw?: string | null): DetectedPlatform | null {
  const url = safeOriginalUrl(raw);
  return url ? detectPlatformFromUrl(url) : null;
}
