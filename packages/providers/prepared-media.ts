import type { readAuthorizedInstagramPost } from "../social/creator-feed";
import { createHash } from "node:crypto";
import { z } from "zod";
import { createJobSandbox } from "./sandbox";
import { hardenAcquisition } from "./acquisition-isolation";
import { hardenSandbox } from "./isolation";
import { acquisitionPolicy } from "../media/acquisition";
import { acquirer } from "../media/acquirer";
import { preparedAcquirer } from "../media/preparedAcquirer";
import { preparedDecoder } from "../media/preparedDecoder";
import { preparedExtraction } from "../media/preparedExtraction";
import { decoderManifest } from "../media/manifest";
import { jpegDimensions } from "../media/jpeg";
import { ensure, PolicyError } from "../policy";
import { readResponseBytes } from "./binary";
import { prepareHostedXPost } from "./x-post-preparation";
import {
  downloadedVideoPostMetadata,
  preparedPostEvidence,
  usesOrderedPostPreparation,
} from "../social/prepared-post";
import { isInstagramSharePath } from "../social/identity.mjs";
import { reportedPreparationIssue } from "../sources/preparation-issues";
import { prepareHostedTools } from "./preparation-startup";
import {
  preparedDownloader as downloader,
  readPreparedDownloader,
} from "./prepared-downloader";
const nativeMetadata = z.object({
  title: z.string().max(160).optional(),
  authorName: z.string().max(160).optional(),
  durationSeconds: z.number().positive().max(600).optional(),
  publishedAt: z.number().optional(),
  resolvedCanonical: z.string().url().max(2048),
  videoPost: downloadedVideoPostMetadata.optional(),
});
const parser = {
  url: "https://files.pythonhosted.org/packages/4f/43/6b89c84f5a6753b1dbc43b8d010443b8f2314a2b94f34e448975d115c962/pysubs2-1.9.0-py3-none-any.whl",
  sha256: "83f1979cb7e064294f0c8473ef672ca2e5c0a7172bbf8ae9b4337899d5cdf01f",
};

export async function prepareHostedEvidence(
  url: string,
  callbacks: {
    stage: (stage: string) => Promise<void>;
    metadata: (metadata: z.infer<typeof nativeMetadata>) => Promise<void>;
    failed?: (receipt: Record<string, unknown>) => Promise<void>;
    maximumDurationMs?: number;
    authorizedInstagram?: Awaited<
      ReturnType<typeof readAuthorizedInstagramPost>
    >;
  },
) {
  const policy = acquisitionPolicy(url);
  if (callbacks.authorizedInstagram || usesOrderedPostPreparation(policy.url))
    return prepareHostedXPost(url, callbacks);
  ensure(
    policy.platform !== "instagram" ||
      !isInstagramSharePath(new URL(policy.url).pathname),
    "UNSUPPORTED_SOURCE",
    "This Instagram share link needs ordered post preparation.",
  );
  const times: Record<string, number> = {};
  const startedAt = Date.now();
  const maximumDurationMs = callbacks.maximumDurationMs ?? 600000;
  ensure(
    Number.isSafeInteger(maximumDurationMs) &&
      maximumDurationMs > 0 &&
      maximumDurationMs <= 600000,
    "INVALID_INPUT",
    "Use a bounded media duration.",
  );
  // The trusted controller verifies the pinned public tool before sending it to an isolated job.
  const [tool, parserBytes] = await prepareHostedTools(async () => {
    const tool = await readPreparedDownloader();
    times.toolReady = Date.now();
    const response = await fetch(parser.url, {
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    ensure(
      response.ok,
      "SETUP_REQUIRED",
      "The pinned caption parser is unavailable.",
    );
    const bytes = await readResponseBytes(response, 4 * 1024 * 1024);
    ensure(
      createHash("sha256").update(bytes).digest("hex") === parser.sha256,
      "POLICY_BLOCKED",
      "Caption parser bytes changed.",
    );
    return [tool, bytes] as const;
  }, callbacks.failed);
  times.toolsReady = Date.now();
  const sandbox = await createJobSandbox("acquisition", 120, policy.domains);
  times.created = Date.now();
  let stopped = false;
  let succeeded = false;
  let phase = "write_files";
  let failure: Record<string, unknown> | null = null;
  let issue: ReturnType<typeof reportedPreparationIssue>;
  const command = async (script: string, timeoutMs: number) => {
    const result = await sandbox.commands.run(script, {
      user: "user",
      cwd: "/home/user/media",
      timeoutMs,
    });
    if (result.exitCode !== 0) issue = reportedPreparationIssue(result.stdout);
    ensure(
      result.exitCode === 0,
      "SOURCE_UNAVAILABLE",
      "The bounded media stage failed. No automatic retry was made.",
    );
  };
  try {
    await sandbox.files.write([
      {
        path: "/home/user/media/request.json",
        data: JSON.stringify({ url: policy.url, maximumDurationMs }),
      },
      { path: "/home/user/media/acquire.py", data: acquirer },
      { path: "/home/user/media/acquire-prepared.py", data: preparedAcquirer },
      {
        path: "/home/user/media/cloud_extraction.py",
        data: preparedExtraction,
      },
      { path: "/home/user/media/decode-prepared.py", data: preparedDecoder },
      { path: "/home/user/tools/yt-dlp", data: tool },
      { path: "/home/user/tools/pysubs2.zip", data: parserBytes },
    ]);
    times.filesWritten = Date.now();
    phase = "permissions";
    const permissions = await sandbox.commands.run(
      "chmod 700 /home/user/tools/yt-dlp",
      { user: "root", timeoutMs: 5000 },
    );
    ensure(
      permissions.exitCode === 0,
      "POLICY_BLOCKED",
      "Downloader permissions could not be established.",
    );
    times.permissions = Date.now();
    phase = "acquisition_isolation";
    await hardenAcquisition(sandbox);
    times.isolated = Date.now();
    phase = "metadata";
    await callbacks.stage("metadata");
    await command(
      "python3 /home/user/media/acquire-prepared.py inspect",
      30000,
    );
    const metadataBytes = await sandbox.files.read(
      "/home/user/media/metadata.json",
    );
    ensure(
      metadataBytes.length <= 370000,
      "INVALID_EVIDENCE",
      "Source metadata exceeded its bound.",
    );
    const metadata = nativeMetadata.parse(JSON.parse(metadataBytes));
    times.metadata = Date.now();
    const { videoPost, ...preview } = metadata;
    await callbacks.metadata(preview);
    phase = "download";
    await callbacks.stage("downloading");
    await command(
      "python3 /home/user/media/acquire-prepared.py download",
      60000,
    );
    times.downloaded = Date.now();
    phase = "decoder_isolation";
    await hardenSandbox(sandbox);
    phase = "decode";
    await callbacks.stage("preparing");
    await command("python3 /home/user/media/decode-prepared.py", 65000);
    times.decoded = Date.now();
    const raw = await sandbox.files.read("/home/user/media/manifest.json");
    ensure(
      raw.length <= 20000,
      "INVALID_EVIDENCE",
      "Media manifest exceeded its bound.",
    );
    const manifest = decoderManifest(JSON.parse(raw), true);
    ensure(
      Math.round(manifest.durationSeconds * 1000) <= maximumDurationMs,
      "QUOTE_CHANGED",
      "The decoded video exceeds the reviewed duration bound.",
    );
    phase = "transfer";
    ensure(
      manifest.frames.length >= 1 && manifest.frames.length <= 8,
      "INVALID_EVIDENCE",
      "Prepared frame count is invalid.",
    );
    const receiptRaw = await sandbox.files.read(
      "/home/user/media/source-receipt.json",
    );
    ensure(
      receiptRaw.length <= 2000,
      "INVALID_EVIDENCE",
      "Source receipt exceeded its bound.",
    );
    const sourceReceipt = z
      .object({
        sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
        mp4ContentHash: z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .optional(),
        sourceBytes: z
          .number()
          .int()
          .positive()
          .max(50 * 1024 * 1024),
        width: z.number().int().positive().max(4096),
        height: z.number().int().positive().max(4096),
        ffmpegVersion: z.string().max(250),
        ffprobeVersion: z.string().max(250),
        pythonVersion: z.string().max(30),
      })
      .parse(JSON.parse(receiptRaw));
    const audio = manifest.audio
      ? await sandbox.files.read("/home/user/media/audio.wav", {
          format: "bytes",
        })
      : undefined;
    ensure(
      !audio || audio.byteLength <= 19500000,
      "INVALID_EVIDENCE",
      "Audio exceeded its bound.",
    );
    const frames = await Promise.all(
      manifest.frames.map(async (frame) => {
        const bytes = await sandbox.files.read(`/home/user/media/${frame.id}`, {
          format: "bytes",
        });
        ensure(
          bytes.byteLength > 0 && bytes.byteLength <= 150000,
          "INVALID_EVIDENCE",
          "Source JPEG exceeded its bound.",
        );
        return {
          id: frame.id.replace(".jpg", ""),
          timestampMs: frame.timestampMs,
          bytes,
          sha256: createHash("sha256").update(bytes).digest("hex"),
          ...jpegDimensions(bytes),
        };
      }),
    );
    let transcript: unknown;
    if (!audio) {
      const result = await sandbox.commands.run(
        "test -f /home/user/media/transcript.json",
        { user: "user", timeoutMs: 3000 },
      );
      if (result.exitCode === 0) {
        const native = await sandbox.files.read(
          "/home/user/media/transcript.json",
        );
        ensure(
          native.length <= 250000,
          "INVALID_EVIDENCE",
          "Native captions exceeded their bound.",
        );
        transcript = JSON.parse(native);
      }
    }
    times.transferred = Date.now();
    await sandbox.kill();
    stopped = true;
    times.stopped = Date.now();
    const post =
      videoPost && sourceReceipt.mp4ContentHash
        ? preparedPostEvidence.parse({
            ...videoPost,
            version: "social-post-evidence-v1",
            provider: "pinned_video_downloader",
            coverage: "single_downloaded_video",
            publishedAt: preview.publishedAt ?? null,
            textHash: createHash("sha256").update(videoPost.text).digest("hex"),
            expectedAssetCount: 1,
            assets: [
              {
                id: "asset-1",
                index: 0,
                kind: "video",
                mime: "video/mp4",
                contentHash: sourceReceipt.mp4ContentHash,
                bytes: sourceReceipt.sourceBytes,
                width: sourceReceipt.width,
                height: sourceReceipt.height,
                durationMs: Math.round(manifest.durationSeconds * 1000),
                animated: false,
                audioStatus: audio || transcript ? "prepared" : "none",
              },
            ],
          })
        : undefined;
    succeeded = true;
    return {
      metadata: preview,
      post,
      manifest,
      sourceReceipt,
      frames,
      audio,
      transcript,
      times,
      startedAt,
      downloaderVersion: downloader.version,
      preparationRecipeHash: createHash("sha256")
        .update(
          JSON.stringify({
            version: "hosted-preparation-v1",
            downloader,
            parser,
            acquirer: createHash("sha256")
              .update(preparedAcquirer)
              .digest("hex"),
            decoder: createHash("sha256").update(preparedDecoder).digest("hex"),
            extraction: createHash("sha256")
              .update(preparedExtraction)
              .digest("hex"),
            ffmpeg: sourceReceipt.ffmpegVersion,
            ffprobe: sourceReceipt.ffprobeVersion,
            python: sourceReceipt.pythonVersion,
          }),
        )
        .digest("hex"),
      sandboxId: sandbox.sandboxId,
      stopped: true as const,
    };
  } catch (error) {
    // Retain only bounded classifications, never provider messages, URLs or stderr.
    failure = {
      phase,
      ...(issue ? { issue } : {}),
      code:
        error instanceof PolicyError ? error.code : "PROVIDER_REQUEST_FAILED",
      errorType:
        error instanceof Error && /^[A-Za-z0-9_]{1,60}$/.test(error.name)
          ? error.name
          : "Error",
    };
    throw error;
  } finally {
    if (!stopped) {
      await sandbox.kill();
      stopped = true;
    }
    if (!succeeded)
      await callbacks.failed?.({
        startedAt,
        completedAt: Date.now(),
        sandboxId: sandbox.sandboxId,
        stopAcknowledged: stopped,
        providerDeletionVerified: false,
        times,
        failure,
      });
  }
}
