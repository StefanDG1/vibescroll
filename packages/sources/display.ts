export const defaultLinkTitle = "Imported video link";

export function postDisplayTitle(source: {
  title?: string;
  url?: string;
  canonical?: string;
  summary?: string;
  linkPreview?: { title?: string };
}) {
  let generated = false;
  try {
    const url = new URL(source.url || source.canonical || "");
    const instagram = /^(?:www\.)?instagram\.com$/.test(url.hostname)
      ? url.pathname.match(/^\/reel\/([A-Za-z0-9_-]+)\/?$/)?.[1]
      : undefined;
    const tiktok = /^(?:www\.)?tiktok\.com$/.test(url.hostname)
      ? url.pathname.match(/^\/@[^/]+\/video\/(\d+)\/?$/)?.[1]
      : /^(?:vm|vt)\.tiktok\.com$/.test(url.hostname)
        ? url.pathname.match(/^\/([A-Za-z0-9]+)\/?$/)?.[1]
        : undefined;
    generated = Boolean(
      (instagram &&
        (source.title?.match(/^instagram reel ([A-Za-z0-9_-]+)$/i)?.[1] ===
          instagram ||
          /^(?:saved )?instagram(?: reel| video)?$/i.test(
            source.title?.trim() ?? "",
          ))) ||
      (tiktok &&
        (source.title?.match(/^tiktok video ([A-Za-z0-9_-]+)$/i)?.[1] ===
          tiktok ||
          /^(?:saved )?tiktok(?: video)?$/i.test(source.title?.trim() ?? ""))),
    );
  } catch {
    // A malformed locator must not turn a custom title into a placeholder.
  }
  const placeholder =
    !source.title?.trim() ||
    source.title === defaultLinkTitle ||
    source.title === "Saved video" ||
    generated;
  const mediaFallback = /^(?:video by .+|tiktok photo post|saved video|imported video link)$/i;
  const title = placeholder ? source.linkPreview?.title || source.title : source.title;
  if (title && mediaFallback.test(title)) {
    const opening = source.summary?.trim().split(/[.!?](?=\s|$)/, 1)[0];
    if (opening) {
      if (opening.length <= 105) return opening;
      const short = opening.slice(0, 100).replace(/\s+\S*$/, "").trim();
      if (short.length >= 30) return `${short}…`;
    }
  }
  return title || "Untitled post";
}
