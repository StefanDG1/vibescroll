import { createHash } from "node:crypto";
import { ensure } from "../policy";
import { readResponseBytes } from "./binary";

export const preparedDownloader = {
  version: "2026.11.23",
  bytes: 3073120,
  sha256: "e8665ed64d6b9172773e812f891fb707a0cb1ee8d9ef4fc1acb00cabee4c5256",
  url: "https://github.com/yt-dlp/yt-dlp/releases/download/2026.11.23/yt-dlp",
};

export async function readPreparedDownloader() {
  const response = await fetch(preparedDownloader.url, {
    signal: AbortSignal.timeout(15000),
  });
  ensure(
    response.ok,
    "SETUP_REQUIRED",
    "The pinned downloader could not be obtained.",
  );
  const tool = await readResponseBytes(response, preparedDownloader.bytes);
  ensure(
    tool.byteLength === preparedDownloader.bytes &&
      createHash("sha256").update(tool).digest("hex") ===
        preparedDownloader.sha256,
    "POLICY_BLOCKED",
    "The pinned downloader bytes changed.",
  );
  return tool;
}
