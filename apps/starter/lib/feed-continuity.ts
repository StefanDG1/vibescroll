import type { FeedPost } from "./home-feed";
export type FeedBookmark = {
  sourceId: string;
  cursor: string | null;
  updatedAt: number;
};
export const feedBookmarkKey = (readerId: string, organizationId: string) =>
  `vibescroll:feed:ready:${readerId}:${organizationId}`;
const maxSeen = 500;
const seenKey = (readerId: string, organizationId: string) =>
  `vibescroll:seen-posts:${readerId}:${organizationId}`;
export const seenPostIdentity = (post: { id: string; generation: number }) =>
  `${post.id}:${post.generation}`;

export function readSeenPosts(raw: string | null): Set<string> {
  if (!raw || raw.length > 64_000) return new Set();
  try {
    const value: unknown = JSON.parse(raw);
    if (Array.isArray(value))
      return new Set(
        value
          .slice(-maxSeen)
          .filter(
            (entry): entry is string =>
              typeof entry === "string" &&
              /^[A-Za-z0-9_-]{1,100}:\d{1,15}$/.test(entry),
          ),
      );
  } catch {
    // Missing or damaged device storage leaves posts unread.
  }
  return new Set();
}

export function seenPostsOnDevice(readerId: string, organizationId: string) {
  try {
    return readSeenPosts(
      localStorage.getItem(seenKey(readerId, organizationId)),
    );
  } catch {
    return new Set<string>();
  }
}

export function rememberSeenPost(
  readerId: string,
  organizationId: string,
  post: { id: string; generation: number },
) {
  const seen = seenPostsOnDevice(readerId, organizationId);
  const key = seenPostIdentity(post);
  if (seen.has(key)) return;
  seen.add(key);
  try {
    localStorage.setItem(
      seenKey(readerId, organizationId),
      JSON.stringify([...seen].slice(-maxSeen)),
    );
  } catch {
    // The post reader still works if browser storage is unavailable.
  }
}

export function orderedReadyPosts(
  posts: FeedPost[],
  seen: ReadonlySet<string>,
) {
  return posts
    .filter((post) => post.state === "ready")
    .sort(
      (a, b) =>
        Number(seen.has(seenPostIdentity(a))) -
          Number(seen.has(seenPostIdentity(b))) || b.createdAt - a.createdAt,
    );
}
export function readFeedBookmark(
  raw: string | null,
  now = Date.now(),
): FeedBookmark | null {
  if (!raw || raw.length > 4600) return null;
  try {
    const value = JSON.parse(raw);
    if (
      value.version !== 1 ||
      typeof value.sourceId !== "string" ||
      !/^[A-Za-z0-9_-]{1,100}$/.test(value.sourceId) ||
      !(
        value.cursor === null ||
        (typeof value.cursor === "string" && value.cursor.length <= 4096)
      ) ||
      !Number.isSafeInteger(value.updatedAt) ||
      value.updatedAt > now ||
      now - value.updatedAt > 7 * 86400000
    )
      return null;
    return {
      sourceId: value.sourceId,
      cursor: value.cursor,
      updatedAt: value.updatedAt,
    };
  } catch {
    return null;
  }
}
export function newReadyPosts(
  posts: FeedPost[],
  head: { id: string; generation: number; createdAt: number }[],
) {
  const known = new Map(posts.map((post) => [post.id, post]));
  const newest = posts.reduce(
    (latest, post) => Math.max(latest, post.createdAt),
    0,
  );
  return head.filter((post) => {
    const old = known.get(post.id as FeedPost["id"]);
    return old
      ? old.state !== "ready" || old.generation !== post.generation
      : post.createdAt > newest;
  }).length;
}
