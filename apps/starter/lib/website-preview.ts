import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import { parse, type DefaultTreeAdapterTypes } from "parse5";
import { publicSourceAddress } from "../../../packages/providers/source-transport";

export type WebsitePreviewMeta = {
  url: string;
  hostname: string;
  title: string | null;
  description: string | null;
  siteName: string | null;
  imageUrl: string | null;
  faviconUrl: string | null;
};

export type WebsiteFile = { body: Buffer; type: string; url: URL };
export type ReadRemoteFile = (
  url: URL,
  kind: "html" | "image",
) => Promise<WebsiteFile | null>;

const HTML_BYTE_LIMIT = 160 * 1024;
const IMAGE_BYTE_LIMIT = 2_500_000;
const META_CACHE_MAX = 500;
const IMAGE_CACHE_MAX = 80;
const META_TTL_MS = 6 * 60 * 60 * 1000;
const META_MISS_TTL_MS = 10 * 60 * 1000;
const IMAGE_TTL_MS = 2 * 60 * 60 * 1000;

const SOCIAL_POST_HOSTS = new Set([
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

type CacheEntry<T> = { value: T; expiresAt: number };
const metaCache = new Map<string, CacheEntry<WebsitePreviewMeta | null>>();
const imageCache = new Map<
  string,
  CacheEntry<{ body: Buffer; type: string } | null>
>();

function cacheGet<T>(cache: Map<string, CacheEntry<T>>, key: string) {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function cacheSet<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number,
  maxEntries: number,
) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  while (cache.size > maxEntries) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export function isSocialPostHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^www\./, "");
  return (
    SOCIAL_POST_HOSTS.has(normalized) ||
    normalized.endsWith(".tiktok.com")
  );
}

export function safeWebsitePreviewUrl(
  raw: string,
  base?: URL,
  { allowHttpUpgrade = false }: { allowHttpUpgrade?: boolean } = {},
): URL | null {
  try {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 2048) return null;
    const candidate =
      allowHttpUpgrade && !base && /^http:\/\//i.test(trimmed)
        ? trimmed.replace(/^http:\/\//i, "https://")
        : trimmed;
    const url = new URL(candidate, base);
    if (
      url.href.length > 2048 ||
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      isIP(url.hostname) ||
      !url.hostname.includes(".") ||
      /(?:^|\.)(?:localhost|local|internal|onion|arpa)$/i.test(url.hostname)
    ) {
      return null;
    }
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

export function detectImageMime(
  body: Buffer,
  contentType: string,
): string | null {
  if (!body.length || body.length > IMAGE_BYTE_LIMIT) return null;
  if (
    body.length >= 8 &&
    body[0] === 0x89 &&
    body[1] === 0x50 &&
    body[2] === 0x4e &&
    body[3] === 0x47 &&
    body[4] === 0x0d &&
    body[5] === 0x0a &&
    body[6] === 0x1a &&
    body[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    body.length >= 3 &&
    body[0] === 0xff &&
    body[1] === 0xd8 &&
    body[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    body.length >= 12 &&
    body.subarray(0, 4).toString("ascii") === "RIFF" &&
    body.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (
    body.length >= 6 &&
    (body.subarray(0, 6).toString("ascii") === "GIF87a" ||
      body.subarray(0, 6).toString("ascii") === "GIF89a")
  ) {
    return "image/gif";
  }
  if (
    body.length >= 12 &&
    body.subarray(4, 8).toString("ascii") === "ftyp" &&
    ["avif", "avis", "mif1"].includes(body.subarray(8, 12).toString("ascii"))
  ) {
    return "image/avif";
  }
  if (
    body.length >= 4 &&
    body[0] === 0x00 &&
    body[1] === 0x00 &&
    (body[2] === 0x01 || body[2] === 0x02) &&
    body[3] === 0x00
  ) {
    return "image/x-icon";
  }
  if (contentType === "image/svg+xml" && body.length <= 256 * 1024) {
    const head = body.subarray(0, 1024).toString("utf8").trimStart();
    if (/^(?:<\?xml[\s\S]*?\?>\s*)?<svg[\s>]/i.test(head)) {
      return "image/svg+xml";
    }
  }
  return null;
}

async function readSafeRemote(
  startUrl: URL,
  kind: "html" | "image",
  signal: AbortSignal,
): Promise<WebsiteFile | null> {
  let url = startUrl;
  for (let redirects = 0; redirects <= 3 && !signal.aborted; redirects++) {
    let addresses;
    try {
      addresses = await lookup(url.hostname, { all: true });
    } catch {
      return null;
    }
    if (
      signal.aborted ||
      !addresses.length ||
      addresses.length > 16 ||
      !addresses.every((entry) => publicSourceAddress(entry.address))
    ) {
      return null;
    }
    const target = url;
    const result = await new Promise<WebsiteFile | string | null>((resolve) => {
      let settled = false;
      const done = (value: WebsiteFile | string | null) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      const req = request(
        target,
        {
          signal,
          agent: false,
          maxHeaderSize: 16384,
          headers: {
            Accept:
              kind === "html"
                ? "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1"
                : "image/avif,image/webp,image/png,image/jpeg,image/gif,image/svg+xml,image/x-icon,*/*;q=0.1",
            "Accept-Encoding": "identity",
            "User-Agent": "VibeScroll/1.0 (+https://scroll.companynerve.com)",
          },
          lookup: (_host, options, callback) => {
            if (options.all) callback(null, addresses);
            else callback(null, addresses[0].address, addresses[0].family);
          },
        },
        (res) => {
          const type = (res.headers["content-type"] ?? "")
            .split(";")[0]
            .trim()
            .toLowerCase();
          if ([301, 302, 303, 307, 308].includes(res.statusCode ?? 0)) {
            res.destroy();
            done(res.headers.location ?? null);
            return;
          }
          const limit = kind === "html" ? HTML_BYTE_LIMIT : IMAGE_BYTE_LIMIT;
          const contentLength = Number(res.headers["content-length"] ?? 0);
          if (
            res.statusCode !== 200 ||
            (kind === "html" &&
              type !== "text/html" &&
              type !== "application/xhtml+xml") ||
            (kind === "image" && contentLength > limit)
          ) {
            res.destroy();
            done(null);
            return;
          }
          const chunks: Buffer[] = [];
          let length = 0;
          res.on("data", (chunk: Buffer) => {
            if (settled) return;
            const part = chunk.subarray(0, limit - length);
            chunks.push(part);
            length += part.length;
            if (kind === "html") {
              const tail = part.toString("latin1");
              if (/<\/head\s*>/i.test(tail)) {
                done({
                  body: Buffer.concat(chunks, length),
                  type,
                  url: target,
                });
                res.destroy();
                return;
              }
            }
            if (length >= limit) {
              done(
                kind === "html"
                  ? { body: Buffer.concat(chunks, length), type, url: target }
                  : null,
              );
              res.destroy();
            }
          });
          res.on("end", () =>
            done({ body: Buffer.concat(chunks, length), type, url: target }),
          );
          res.on("close", () => done(null));
          res.on("error", () => done(null));
        },
      );
      req.on("error", () => done(null));
      req.end();
    });
    if (typeof result !== "string") return result;
    const next = safeWebsitePreviewUrl(result, url);
    if (!next) return null;
    url = next;
  }
  return null;
}

function cleanText(raw: string | undefined | null, maxLength: number): string | null {
  if (!raw) return null;
  const normalized = raw.replace(/\s+/gu, " ").trim();
  if (!normalized) return null;
  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength - 1).trimEnd()}…`
    : normalized;
}

function textContent(node: DefaultTreeAdapterTypes.Node): string {
  if ("value" in node && typeof node.value === "string") return node.value;
  if ("childNodes" in node && Array.isArray(node.childNodes)) {
    return node.childNodes.map(textContent).join("");
  }
  return "";
}

export function extractWebsitePreviewMeta(
  html: string,
  pageUrl: URL,
): WebsitePreviewMeta {
  const document = parse(html);
  const meta = new Map<string, string>();
  const icons: URL[] = [];
  const touchIcons: URL[] = [];
  let base: URL | null = null;
  let documentTitle: string | null = null;

  function visit(node: DefaultTreeAdapterTypes.Node) {
    if ("tagName" in node) {
      if (node.tagName === "body") return;
      if (node.tagName === "base" && !base) {
        const href = node.attrs.find((a) => a.name === "href")?.value ?? "";
        base = safeWebsitePreviewUrl(href, pageUrl);
      } else if (node.tagName === "title" && !documentTitle) {
        documentTitle = cleanText(textContent(node), 140);
      } else if (node.tagName === "meta") {
        const attrs = new Map(
          node.attrs.map(({ name, value }) => [name.toLowerCase(), value]),
        );
        const key = (attrs.get("property") ?? attrs.get("name") ?? "")
          .trim()
          .toLowerCase();
        const content = attrs.get("content")?.trim();
        if (key && content && !meta.has(key)) {
          meta.set(key, content);
        }
      } else if (node.tagName === "link") {
        const attrs = new Map(
          node.attrs.map(({ name, value }) => [name.toLowerCase(), value]),
        );
        const rel = (attrs.get("rel") ?? "").toLowerCase().split(/\s+/);
        const href = attrs.get("href");
        const resolved = href
          ? safeWebsitePreviewUrl(href, base ?? pageUrl)
          : null;
        if (resolved) {
          if (rel.includes("icon")) icons.push(resolved);
          else if (
            rel.includes("apple-touch-icon") ||
            rel.includes("apple-touch-icon-precomposed")
          ) {
            touchIcons.push(resolved);
          }
        }
      }
    }
    if ("childNodes" in node && Array.isArray(node.childNodes)) {
      node.childNodes.forEach(visit);
    }
  }
  visit(document);

  const title =
    cleanText(meta.get("og:title"), 140) ??
    cleanText(meta.get("twitter:title"), 140) ??
    documentTitle;
  const description =
    cleanText(meta.get("og:description"), 220) ??
    cleanText(meta.get("twitter:description"), 220) ??
    cleanText(meta.get("description"), 220);
  const siteName = cleanText(meta.get("og:site_name"), 60);

  const rawImage =
    meta.get("og:image:secure_url") ??
    meta.get("og:image") ??
    meta.get("twitter:image") ??
    meta.get("twitter:image:src");
  const resolvedImage = rawImage
    ? safeWebsitePreviewUrl(rawImage, base ?? pageUrl, {
        allowHttpUpgrade: true,
      })
    : null;

  const chosenFavicon =
    icons[icons.length - 1] ??
    touchIcons[0] ??
    safeWebsitePreviewUrl("/favicon.ico", pageUrl);

  return {
    url: pageUrl.href,
    hostname: pageUrl.hostname.replace(/^www\./, ""),
    title,
    description,
    siteName,
    imageUrl: resolvedImage?.href ?? null,
    faviconUrl: chosenFavicon?.href ?? null,
  };
}

export async function fetchWebsitePreview(
  rawUrl: string,
  readOverride?: ReadRemoteFile,
): Promise<WebsitePreviewMeta | null> {
  const start = safeWebsitePreviewUrl(rawUrl, undefined, {
    allowHttpUpgrade: true,
  });
  if (!start || isSocialPostHost(start.hostname)) return null;

  if (!readOverride) {
    const cached = cacheGet(metaCache, start.href);
    if (cached !== undefined) return cached;
  }

  const signal = AbortSignal.timeout(4500);
  const load =
    readOverride ??
    ((url: URL, kind: "html" | "image") =>
      readSafeRemote(url, kind, signal).catch(() => null));
  const page = await load(start, "html");
  if (!page || !page.body.length) {
    if (!readOverride) {
      cacheSet(metaCache, start.href, null, META_MISS_TTL_MS, META_CACHE_MAX);
    }
    return null;
  }

  const extracted = extractWebsitePreviewMeta(
    page.body.toString("utf8"),
    page.url,
  );
  const usable =
    extracted.title || extracted.description || extracted.imageUrl
      ? extracted
      : null;

  if (!readOverride) {
    cacheSet(
      metaCache,
      start.href,
      usable,
      usable ? META_TTL_MS : META_MISS_TTL_MS,
      META_CACHE_MAX,
    );
  }
  return usable;
}

export async function fetchWebsitePreviewImage(
  rawUrl: string,
  readOverride?: ReadRemoteFile,
): Promise<{ body: Buffer; type: string } | null> {
  const start = safeWebsitePreviewUrl(rawUrl, undefined, {
    allowHttpUpgrade: true,
  });
  if (!start) return null;

  if (!readOverride) {
    const cached = cacheGet(imageCache, start.href);
    if (cached !== undefined) return cached;
  }

  const signal = AbortSignal.timeout(5000);
  const load =
    readOverride ??
    ((url: URL, kind: "html" | "image") =>
      readSafeRemote(url, kind, signal).catch(() => null));
  const file = await load(start, "image");
  const mime = file ? detectImageMime(file.body, file.type) : null;
  const result = file && mime ? { body: file.body, type: mime } : null;

  if (!readOverride) {
    cacheSet(
      imageCache,
      start.href,
      result,
      result ? IMAGE_TTL_MS : META_MISS_TTL_MS,
      IMAGE_CACHE_MAX,
    );
  }
  return result;
}
