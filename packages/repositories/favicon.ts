export const faviconByteLimit = 96 * 1024;
const iconName =
  /^(favicon(?:[-_.]\d{1,4}(?:x\d{1,4})?)?|apple-touch-icon(?:[-_.]\d{1,4}x\d{1,4})?|icon)\.(svg|png|ico|webp|jpe?g)$/i;
const assetDirectory =
  /^(?:(?:public|static|assets|images|img|icons|favicons|_static|www|app|src)\/){0,4}$/i;
const packageDirectory =
  /^(?:(?:apps|packages)\/[\w.-]+\/|(?:docs|web|website|site|frontend|client)\/)/i;
const formats = new Map([
  ["svg", "image/svg+xml"],
  ["png", "image/png"],
  ["ico", "image/x-icon"],
  ["webp", "image/webp"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
]);

export function repositoryFaviconPaths(paths: string[], name: string) {
  const project = name.toLowerCase();
  return paths
    .flatMap((path) => {
      const slash = path.lastIndexOf("/");
      const directory = path.slice(0, slash + 1);
      const file = iconName.exec(path.slice(slash + 1));
      if (!file || path.length > 240) return [];
      const localDirectory = directory.replace(packageDirectory, "");
      if (!assetDirectory.test(localDirectory)) return [];
      const app = directory
        .slice(0, directory.length - localDirectory.length)
        .toLowerCase();
      const isAppIcon = /(?:^|\/)app\/$/.test(localDirectory);
      if (file[1].toLowerCase() === "icon" && !isAppIcon) return [];
      const score =
        (app.includes(`/${project}/`) ? 1 : app ? 14 : 0) +
        (file[1].toLowerCase() === "favicon" ? 0 : 6) +
        (localDirectory.match(/\//g)?.length ?? 0) +
        ({ svg: 0, png: 1, ico: 2 }[
          file[2].toLowerCase() as "svg" | "png" | "ico"
        ] ?? 3);
      return [{ path, score }];
    })
    .sort((a, b) => a.score - b.score || a.path.localeCompare(b.path))
    .map(({ path }) => path);
}

export function faviconType(bytes: Uint8Array, extension: string) {
  if (bytes.length > faviconByteLimit) return null;
  const data = Buffer.from(bytes);
  const type = formats.get(extension.toLowerCase());
  if (
    type === "image/png" &&
    data.length >= 33 &&
    data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return type;
  if (
    type === "image/x-icon" &&
    data.length > 22 &&
    data.readUInt32LE(0) === 65536 &&
    data.readUInt16LE(4) > 0
  ) {
    const start = data.readUInt32LE(18);
    const length = data.readUInt32LE(14);
    if (start >= 22 && length > 0 && start + length <= data.length) return type;
  }
  if (
    type === "image/webp" &&
    data.length >= 16 &&
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  )
    return type;
  if (
    type === "image/jpeg" &&
    data.length >= 4 &&
    data[0] === 255 &&
    data[1] === 216 &&
    data[2] === 255
  )
    return type;
  if (
    type === "image/svg+xml" &&
    /^(?:\s|<\?xml[^?]*\?>|<!--[\s\S]*?-->)*<svg(?:\s|>)/i.test(
      data.toString("utf8"),
    )
  )
    return type;
  return null;
}

export async function boundedFaviconResponse(
  response: Response,
  maxBytes: number,
) {
  if (
    !response.ok ||
    !response.body ||
    Number(response.headers.get("content-length")) > maxBytes
  ) {
    await response.body?.cancel();
    return null;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, length);
      length += value.length;
      if (length > maxBytes) return null;
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
