import { classifySourceUrl } from "../../../packages/sources/classify";

const preferenceKey = (viewerId: string) => `vibescroll:auto-clipboard-save:${viewerId}`;

export function clipboardSaveEnabled(viewerId: string) {
  try { return localStorage.getItem(preferenceKey(viewerId)) !== "off"; }
  catch { return true; }
}

export function setClipboardSaveEnabled(viewerId: string, enabled: boolean) {
  try { localStorage.setItem(preferenceKey(viewerId), enabled ? "on" : "off"); }
  catch { /* Leave the account usable if browser storage is blocked. */ }
}

export async function clipboardPostLink(onlyIfAllowed = false) {
  try {
    if (onlyIfAllowed) {
      const permission = await navigator.permissions.query({ name: "clipboard-read" as PermissionName });
      if (permission.state !== "granted") return "";
    }
    const text = (await navigator.clipboard.readText()).trim();
    if (text.length > 2048 || /\s/.test(text)) return "";
    return classifySourceUrl(text).canonical;
  } catch {
    return "";
  }
}

export function cloudAcceptsLink(url: string) {
  if (!URL.canParse(url)) return false;
  const host = new URL(url).hostname.replace(/^www\./, "");
  return ["instagram.com", "tiktok.com", "vm.tiktok.com", "vt.tiktok.com", "x.com", "twitter.com"].includes(host);
}
