import {
  containsPhrase,
  normalizeSearchText,
  oneEditSearchWord,
  searchTerms,
} from "../../../packages/search/ranking";
import { postDisplayTitle } from "../../../packages/sources/display";

type SnapshotRow = Record<string, any>;

export function searchLocalPosts(
  query: string,
  posts: SnapshotRow[],
  sources: Record<string, SnapshotRow>,
) {
  const normalized = normalizeSearchText(query);
  if (!normalized) return posts;
  const words = searchTerms(normalized);
  return posts.flatMap((post) => {
    const source = sources[post._id];
    const title = postDisplayTitle(post);
    const author = post.linkPreview?.authorName ?? "";
    const handle = post.linkPreview?.authorHandle ?? post.creator?.key ??
      String(post.url ?? "").match(/\/@([^/]+)\//)?.[1] ?? "";
    const exact = [title, post.title, author, handle, post.url, post.canonical]
      .some((value) => typeof value === "string" &&
        normalizeSearchText(value).replace(/^@/, "") === normalized.replace(/^@/, ""));
    const excerpts = [
      post.summary,
      source?.preparedService?.post?.text,
      ...((source?.analysis?.insights ?? []) as SnapshotRow[])
        .flatMap((insight) => [insight.title, insight.claim]),
      ...(post.mainPoints ?? []),
      source?.text,
      ...((source?.preparedService?.transcript ?? []) as SnapshotRow[]).map((segment) => segment.text),
    ].filter((value): value is string => typeof value === "string" && value.trim().length > 0);
    const tokens = searchTerms([title, author, handle, ...(post.tags ?? []), ...excerpts].join(" "));
    const tokenKeys = new Set(tokens);
    const matched = words.filter((word, index) =>
      tokenKeys.has(word) || (
        index === words.length - 1 && word.length >= 3 &&
        tokens.some((token) => token.startsWith(word))
      ),
    ).length;
    const excerpt = excerpts.find((value) => containsPhrase(value, normalized));
    const typo = !matched && words.length === 1 &&
      tokens.some((token) => oneEditSearchWord(words[0], token));
    if (!exact && !excerpt && !typo &&
      (!words.length || matched < Math.max(1, Math.ceil(words.length * .6))))
      return [];
    const score = Number(exact) * 100 + Number(containsPhrase(title, normalized)) * 20 +
      Number(Boolean(excerpt)) * 10 + matched;
    const searchMatch = excerpt ?? excerpts.find((value) =>
      words.some((word) => containsPhrase(value, word)),
    );
    return [{
      post: searchMatch
        ? { ...post, searchMatch: { title, excerpt: searchMatch } }
        : post,
      score,
    }];
  }).sort((a, b) => b.score - a.score || b.post.createdAt - a.post.createdAt)
    .map(({ post }) => post);
}
