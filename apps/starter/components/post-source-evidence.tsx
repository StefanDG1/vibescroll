"use client";

import Image from "next/image";
import { useState } from "react";
import { isCloudObservedMedia } from "../../../packages/social/contracts";
import { TypedSourceEvidence } from "./typed-source-evidence";

type EvidenceFrame = {
  id: string;
  startMs: number;
  mediaKind?: "image" | "video";
  sourceAssetId?: string;
  sourceAssetIndex?: number;
};

export function PostSourceEvidence({
  detail,
  demo,
  ready,
  savedFrames,
  insights,
  untimedImages,
  imageLabel,
  onViewFrame,
}: {
  detail: any;
  demo: boolean;
  ready: boolean;
  savedFrames: EvidenceFrame[];
  insights: { evidence?: { kind: string; id: string }[] }[];
  untimedImages: boolean;
  imageLabel: (id: string) => string;
  onViewFrame: (id: string) => void;
}) {
  const [allFrames, setAllFrames] = useState(false);
  const cloudSpeechSegments =
    detail.preparedService?.transcript ??
    (isCloudObservedMedia(detail.orderedMedia?.post)
      ? detail.orderedMedia.post.segments
      : (detail.sharedCloud?.transcript ?? null));
  const frameLabel = (frame: EvidenceFrame) =>
    frame.sourceAssetId && frame.sourceAssetIndex !== undefined
      ? `Attachment ${frame.sourceAssetIndex + 1} · ${frame.mediaKind === "image" ? "Image" : `${(frame.startMs / 1000).toFixed(1)}s`}`
      : untimedImages
        ? imageLabel(frame.id)
        : `${(frame.startMs / 1000).toFixed(1)}s`;
  const citedFrames = new Set(
    insights.flatMap((insight) =>
      (insight.evidence ?? [])
        .filter((evidence) => evidence.kind === "frame")
        .map((evidence) => evidence.id),
    ),
  );
  const highlightedFrames = savedFrames.filter((frame) =>
    citedFrames.has(frame.id),
  );
  const visibleFrames = allFrames
    ? savedFrames
    : highlightedFrames.length
      ? highlightedFrames.slice(0, 8)
      : savedFrames.slice(0, 4);
  return (
    <details
      className="post-reader-evidence"
      id="post-settings-evidence"
      tabIndex={-1}
    >
      <summary>Source evidence</summary>
      <details id="source-transcript" tabIndex={-1}>
        <summary>
          {detail.kind === "text"
            ? "Original supplied text and corrections"
            : "Original transcript and corrections"}
        </summary>
        {cloudSpeechSegments ? (
          cloudSpeechSegments.length ? (
            cloudSpeechSegments.map((segment: any) => (
              <div key={segment.id}>
                <p className="fine">
                  Original transcript segment:{" "}
                  {(segment.startMs / 1000).toFixed(1)}–
                  {(segment.endMs / 1000).toFixed(1)} seconds.
                </p>
                <p style={{ whiteSpace: "pre-wrap" }}>{segment.text}</p>
              </div>
            ))
          ) : (
            <p>Original transcript is unavailable.</p>
          )
        ) : (
          <>
            <p style={{ whiteSpace: "pre-wrap" }}>
              {detail.originalText ??
                detail.text ??
                (detail.kind === "text"
                  ? "Original supplied text is unavailable."
                  : "Original transcript is unavailable.")}
            </p>
            {detail.originalText && (
              <p>Current user correction: {detail.text}</p>
            )}
          </>
        )}
        {!cloudSpeechSegments &&
          (detail.originalMediaEvidence ?? detail.mediaEvidence)
            ?.filter((e: any) => e.kind === "transcript")
            .map((e: any) => (
              <p key={e.id} className="fine">
                Original transcript segment: {(e.startMs / 1000).toFixed(1)}–
                {(e.endMs / 1000).toFixed(1)} seconds.
              </p>
            ))}
        {detail.analysis?.correctedText && (
          <p>Confirmed correction: {detail.analysis.correctedText}</p>
        )}
      </details>
      {(detail.preparedService?.post?.text ||
        detail.acquisition?.description) && (
        <details id="source-caption" className="panel" tabIndex={-1}>
          <summary>Post caption</summary>
          <p style={{ whiteSpace: "pre-wrap" }}>
            {detail.preparedService?.post?.text ??
              detail.acquisition.description}
          </p>
        </details>
      )}
      {!demo && savedFrames.length > 0 && (
        <section
          className="panel"
          aria-label={
            detail.preparedService?.post
              ? "Attachment evidence"
              : untimedImages
                ? "Image evidence"
                : "Video evidence"
          }
        >
          <h2>
            {detail.preparedService?.post
              ? "Attachment evidence"
              : untimedImages
                ? "Image evidence"
                : "Video evidence"}
          </h2>
          <div className="evidence-grid">
            {visibleFrames.map((frame) => (
              <figure key={frame.id}>
                <button
                  type="button"
                  className="evidence-image-button"
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    onViewFrame(frame.id);
                  }}
                >
                  <Image
                    src={`/api/evidence/${encodeURIComponent(frame.id)}?inline=true`}
                    alt={`Private source evidence: ${frameLabel(frame)}`}
                    width={960}
                    height={540}
                    unoptimized
                    loading="lazy"
                    decoding="async"
                  />
                </button>
                <figcaption>{frameLabel(frame)}</figcaption>
              </figure>
            ))}
          </div>
          {savedFrames.length > visibleFrames.length || allFrames ? (
            <button
              className="secondary"
              type="button"
              onClick={() => setAllFrames((current) => !current)}
            >
              {allFrames
                ? `Show fewer ${untimedImages ? "images" : "frames"}`
                : `View all ${savedFrames.length} ${untimedImages ? "images" : "frames"}`}
            </button>
          ) : null}
          <p className="fine">
            {untimedImages
              ? "Images support the analysis. Open one to inspect the evidence."
              : "Selected frames support the analysis. Sampling can miss short scenes."}
          </p>
        </section>
      )}
      {!demo && ready && detail.evidenceRegistry && (
        <section className="panel">
          <h2>Acquired source evidence</h2>
          <p>
            Inspect this retained revision before approving analysis. Retrieval
            and analysis are separate actions.
          </p>
          <TypedSourceEvidence
            evidenceRegistry={detail.evidenceRegistry}
            sourceRevision={detail.sourceRevision}
          />
          <a
            href="/help/first-useful-insight"
            target="_blank"
            rel="noopener noreferrer"
          >
            Evidence and coverage help
          </a>
        </section>
      )}
    </details>
  );
}
