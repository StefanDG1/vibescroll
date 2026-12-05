export const defaultPostsStatus = "ready";

export function uploadDateFilter(value: string | null | undefined) {
  return value === "7" || value === "30" || value === "365" ? value : "";
}

export function publishedAfterFor(value: string | undefined, now = Date.now()) {
  const days = Number(uploadDateFilter(value));
  if (!days) return undefined;
  const day = 86_400_000;
  return Math.floor(now / day) * day - (days - 1) * day;
}
