import {
  boundedFaviconResponse,
  faviconByteLimit,
  faviconType,
  repositoryFaviconPaths,
} from "../repositories/favicon";

const conventionalPaths = [
  "",
  "app/",
  "src/app/",
  "public/",
  "static/",
  "src/assets/",
  "assets/",
].flatMap((directory) =>
  ["svg", "ico", "png"].map((ext) => `${directory}favicon.${ext}`),
);

export async function githubFavicon(
  repo: { providerId: number; fullName: string },
  token: string,
) {
  const signal = AbortSignal.timeout(6000);
  async function get(
    path: string,
    maximum: number,
    accept = "application/vnd.github+json",
  ) {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${repo.fullName}${path}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: accept,
            "X-GitHub-Api-Version": "2022-11-28",
          },
          signal,
          redirect: "error",
        },
      );
      return await boundedFaviconResponse(response, maximum);
    } catch {
      return null;
    }
  }
  async function json(path: string, maximum: number) {
    const bytes = await get(path, maximum);
    try {
      return bytes && JSON.parse(bytes.toString("utf8"));
    } catch {
      return null;
    }
  }
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo.fullName)) return null;
  const metadata = await json("", 64 * 1024);
  if (
    metadata?.id !== repo.providerId ||
    typeof metadata.default_branch !== "string"
  )
    return null;
  const ref = encodeURIComponent(metadata.default_branch);
  const [owner, name] = repo.fullName.split("/");
  const result = await json(`/git/trees/${ref}?recursive=1`, 1024 * 1024);
  const byPath = new Map<string, string>();
  for (const entry of Array.isArray(result?.tree) ? result.tree : []) {
    if (
      entry?.type === "blob" &&
      ["100644", "100755"].includes(entry.mode) &&
      typeof entry.path === "string" &&
      Number.isInteger(entry.size) &&
      entry.size > 0 &&
      entry.size <= faviconByteLimit &&
      /^[a-f\d]{40}$/.test(entry.sha)
    )
      byPath.set(entry.path, entry.sha);
  }
  const candidates = repositoryFaviconPaths([...byPath.keys()], name).slice(
    0,
    6,
  );
  if (!result || result.truncated) {
    for (const path of conventionalPaths) {
      if (!byPath.has(path)) candidates.push(path);
    }
  }
  async function icon(path: string) {
    const sha = byPath.get(path);
    const bytes = await get(
      sha ? `/git/blobs/${sha}` : `/contents/${path}?ref=${ref}`,
      faviconByteLimit,
      "application/vnd.github.raw+json",
    );
    const type = bytes && faviconType(bytes, path.split(".").pop() ?? "");
    return type && bytes ? { type, bytes: bytes.toString("base64") } : null;
  }
  for (
    let offset = 0;
    offset < candidates.length && !signal.aborted;
    offset += 3
  ) {
    const icons = await Promise.all(
      candidates.slice(offset, offset + 3).map(icon),
    );
    const match = icons.find(Boolean);
    if (match) return { icon: match, homepage: null };
  }
  return {
    icon: null,
    homepage:
      typeof metadata.homepage === "string" &&
      metadata.homepage.trim() &&
      metadata.homepage.length <= 2048
        ? metadata.homepage.trim()
        : metadata.has_pages === true
          ? `https://${owner}.github.io/${name}/`
          : null,
  };
}
