import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import { parse, type DefaultTreeAdapterTypes } from "parse5";
import { publicSourceAddress } from "../../../packages/providers/source-transport";
import {
  faviconByteLimit,
  faviconType,
} from "../../../packages/repositories/favicon";

type WebsiteFile = { body: Buffer; type: string; url: URL };
type ReadWebsiteFile = (
  url: URL,
  kind: "html" | "manifest" | "image",
) => Promise<WebsiteFile | null>;

function websiteUrl(raw: string, base?: URL) {
  try {
    const url = new URL(raw, base);
    if (
      url.href.length > 2048 ||
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      isIP(url.hostname) ||
      !url.hostname.includes(".") ||
      /(?:^|\.)(?:localhost|local|internal|onion|github\.com|githubusercontent\.com)$/.test(
        url.hostname,
      )
    )
      return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

async function readWebsiteFile(
  url: URL,
  kind: Parameters<ReadWebsiteFile>[1],
  signal: AbortSignal,
): Promise<WebsiteFile | null> {
  for (let redirects = 0; redirects <= 2 && !signal.aborted; redirects++) {
    const addresses = await lookup(url.hostname, { all: true });
    if (
      signal.aborted ||
      !addresses.length ||
      addresses.length > 16 ||
      !addresses.every((entry) => publicSourceAddress(entry.address))
    )
      return null;
    const target = url;
    const result = await new Promise<WebsiteFile | string | null>((resolve) => {
      const req = request(
        target,
        {
          signal,
          agent: false,
          maxHeaderSize: 16384,
          headers: {
            Accept:
              kind === "html"
                ? "text/html"
                : kind === "image"
                  ? "image/*"
                  : "application/manifest+json, application/json",
            "Accept-Encoding": "identity",
            "User-Agent": "VibeScroll project favicon",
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
            resolve(res.headers.location ?? null);
            return;
          }
          const limit = kind === "html" ? 128 * 1024 : faviconByteLimit;
          if (
            res.statusCode !== 200 ||
            (kind === "html" && type !== "text/html") ||
            (kind !== "html" && Number(res.headers["content-length"]) > limit)
          ) {
            res.destroy();
            resolve(null);
            return;
          }
          const chunks: Buffer[] = [];
          let length = 0;
          res.on("data", (chunk: Buffer) => {
            const part = chunk.subarray(0, limit - length);
            chunks.push(part);
            length += part.length;
            if (length === limit) {
              resolve(
                kind === "html"
                  ? { body: Buffer.concat(chunks, length), type, url: target }
                  : null,
              );
              res.destroy();
            }
          });
          res.on("end", () =>
            resolve({ body: Buffer.concat(chunks, length), type, url: target }),
          );
          res.on("close", () => resolve(null));
          res.on("error", () => resolve(null));
        },
      );
      req.on("error", () => resolve(null));
      req.end();
    });
    if (typeof result !== "string") return result;
    const next = websiteUrl(result, url);
    if (!next) return null;
    url = next;
  }
  return null;
}

function declaredIcons(page: WebsiteFile) {
  const document = parse(page.body.toString("utf8"));
  const links: Map<string, string>[] = [];
  let base: URL | null = null;
  function visit(node: DefaultTreeAdapterTypes.Node) {
    if ("tagName" in node && node.tagName === "base" && !base)
      base = websiteUrl(
        node.attrs.find((attribute) => attribute.name === "href")?.value ?? "",
        page.url,
      );
    if ("tagName" in node && node.tagName === "link")
      links.push(new Map(node.attrs.map(({ name, value }) => [name, value])));
    if (
      "childNodes" in node &&
      (!("tagName" in node) || node.tagName !== "body")
    )
      node.childNodes.forEach(visit);
  }
  visit(document);
  const icons: URL[] = [],
    touchIcons: URL[] = [];
  let manifest: URL | null = null;
  for (const link of links) {
    const rel = (link.get("rel") ?? "").toLowerCase().split(/\s+/);
    const href = link.get("href");
    const url = href && websiteUrl(href, base ?? page.url);
    if (!url) continue;
    if (rel.includes("icon")) icons.push(url);
    else if (
      rel.includes("apple-touch-icon") ||
      rel.includes("apple-touch-icon-precomposed")
    )
      touchIcons.push(url);
    else if (rel.includes("manifest")) manifest ??= url;
  }
  return { icons: [...icons.reverse(), ...touchIcons], manifest };
}

const iconExtensions: Record<string, string> = {
  "image/vnd.microsoft.icon": "ico",
  "image/x-icon": "ico",
  "image/svg+xml": "svg",
  "image/png": "png",
  "image/webp": "webp",
  "image/jpeg": "jpg",
};

export async function detectWebsiteFavicon(
  homepage: string,
  read?: ReadWebsiteFile,
) {
  const address = homepage.trim().replace(/^http:\/\//i, "https://");
  const start = websiteUrl(
    /^[\w.-]+\.[a-z]{2,}(?:\/|$)/i.test(address)
      ? `https://${address}`
      : address,
  );
  if (!start) return null;
  const signal = AbortSignal.timeout(4200);
  const load =
    read ??
    ((url, kind) => readWebsiteFile(url, kind, signal).catch(() => null));
  const page = await load(start, "html");
  const current = page?.url ?? start;
  const { icons, manifest } = page
    ? declaredIcons(page)
    : { icons: [], manifest: null };
  const seen = new Set<string>();
  async function pick(urls: URL[]) {
    const candidates = urls
      .filter((url) => {
        if (seen.has(url.href)) return false;
        seen.add(url.href);
        return true;
      })
      .slice(0, 4);
    const found = await Promise.all(
      candidates.map(async (url) => {
        const file = await load(url, "image");
        if (!file) return null;
        const type = faviconType(
          file.body,
          iconExtensions[file.type] ?? file.url.pathname.split(".").pop() ?? "",
        );
        return type ? { body: file.body, type } : null;
      }),
    );
    return found.find(Boolean) ?? null;
  }
  const declared = await pick(icons);
  if (declared) return declared;
  if (manifest && !signal.aborted) {
    const file = await load(manifest, "manifest");
    if (file) {
      try {
        const entries: unknown = JSON.parse(file.body.toString("utf8")).icons;
        if (Array.isArray(entries)) {
          const found = await pick(
            entries.slice(0, 12).flatMap((entry) => {
              const url =
                typeof entry?.src === "string" &&
                websiteUrl(entry.src, file.url);
              return url ? [url] : [];
            }),
          );
          if (found) return found;
        }
      } catch {
        // A missing or malformed manifest still allows the conventional paths.
      }
    }
  }
  if (signal.aborted) return null;
  const directory = new URL(
    current.pathname.endsWith("/") ? current.pathname : current.pathname + "/",
    current,
  );
  const names = [
    "favicon.ico",
    "favicon.svg",
    "favicon.png",
    "apple-touch-icon.png",
  ];
  const local = await pick(names.map((name) => new URL(name, directory)));
  if (
    local ||
    directory.pathname === "/" ||
    current.hostname.endsWith(".github.io") ||
    signal.aborted
  )
    return local;
  return pick(names.map((name) => new URL("/" + name, current)));
}
