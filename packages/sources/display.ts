export const defaultLinkTitle = "Imported video link";
export const analyzedPostTitleLimit = 78;
export const postHeadlineInstructions = "Write a standalone postTitle of at most 78 characters about the specific topic. Write it independently of the summary and leave out ellipses, clickbait, and unsupported claims.";

export function usablePostHeadline(value: string | undefined) {
  if (!value) return undefined;
  const title = value.trim().replace(/\s+/gu, " ");
  return title && title.length <= analyzedPostTitleLimit &&
    /\p{L}/u.test(title) && !/(?:…|\.{3}|https?:\/\/)/iu.test(title)
    ? title
    : undefined;
}

export function postDisplayTitle(source: {
  title?: string;
  url?: string;
  canonical?: string;
  summary?: string;
  state?: string;
  kind?: string;
  generation?: number;
  selectedAnalysisVersionId?: string;
  postHeadline?: { text: string; generation: number; analysisVersionId?: string };
  analysis?: { postTitle?: string; insights?: readonly { title: string }[] };
  mainPoints?: readonly string[];
  linkPreview?: { title?: string; authorName?: string };
}) {
  const analysisTitle = usablePostHeadline(source.analysis?.postTitle);
  if (analysisTitle) return analysisTitle;
  if (source.postHeadline && source.postHeadline.generation === source.generation &&
    (!source.postHeadline.analysisVersionId || source.postHeadline.analysisVersionId === source.selectedAnalysisVersionId)) {
    const stored = usablePostHeadline(source.postHeadline.text);
    if (stored) return stored;
  }
  let generated = false;
  let platform = "";
  try {
    const url = new URL(source.url || source.canonical || "");
    const domain = url.hostname.replace(/^(www|m|vm|vt)\./, "");
    platform = { "instagram.com": "Instagram", "tiktok.com": "TikTok", "youtube.com": "YouTube", "youtu.be": "YouTube", "x.com": "X", "twitter.com": "X", "linkedin.com": "LinkedIn" }[domain] ?? "";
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
  const title = source.title?.trim();
  const nativeTitle = source.linkPreview?.title?.trim();
  const placeholder = /^(?:(?:instagram reel|tiktok video)(?: [\w-]+)?|(?:x post|video) by .+|tiktok photo post|saved video|imported video link)$/i;
  if (title && !generated && !placeholder.test(title)) return title;
  if (nativeTitle && !placeholder.test(nativeTitle)) return nativeTitle;
  const insightTitle = (source.mainPoints ?? source.analysis?.insights?.map((insight) => insight.title) ?? [])
    .map(usablePostHeadline).find(Boolean);
  if (insightTitle) return insightTitle;
  const format = platform === "Instagram" && source.kind === "video" ? "reel" : "post";
  const label = platform ? `${platform} ${format}` : `Saved ${format}`;
  const author = source.linkPreview?.authorName?.trim();
  return (author && usablePostHeadline(`${label} by ${author}`)) || label;
}
