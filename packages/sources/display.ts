export const defaultLinkTitle = "Imported video link";
export const analyzedPostTitleLimit = 78;

export function compactPostTitle(value: string) {
  const title = value.trim().replace(/\s+/gu, " ");
  const characters = Array.from(title);
  if (characters.length <= analyzedPostTitleLimit) return title;
  const prefix = characters.slice(0, analyzedPostTitleLimit - 1).join("");
  const wholeWords = prefix.replace(/\s+\S*$/u, "");
  return `${wholeWords.length >= 40 ? wholeWords : prefix}…`;
}

export function postDisplayTitle(source: {
  title?: string;
  url?: string;
  canonical?: string;
  summary?: string;
  state?: string;
  analysis?: { postTitle?: string };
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
  const opening = title && mediaFallback.test(title)
    ? source.summary?.trim().split(/[.!?](?=\s|$)/, 1)[0]
    : undefined;
  const display = source.analysis?.postTitle?.trim() || opening || title || "Untitled post";
  return source.state === "ready" || opening ? compactPostTitle(display) : display;
}
