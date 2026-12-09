"use client";
import { useEffect, useState } from "react";
import { SettingsPanel } from "./settings-panel";
import { PostSourceEvidence } from "./post-source-evidence";
import { PreparedAnalysisControl } from "./prepared-analysis-control";
import { AnalysisHistory } from "./analysis-history";
import { SourceAcquisitionPanel } from "./source-acquisition-panel";
import { AssistantIntakeStatus } from "./assistant-intake-status";
import { EvidenceViewer } from "./evidence-viewer";
import { LibrarySkeleton } from "./library-skeleton";
import { ErrorState } from "./assistant-elements/error-state";
import { isCloudObservedMedia } from "../../../packages/social/contracts";
import {
  cloudCitationForDisplay,
  sourceEvidenceFrames,
} from "../../../packages/media/cloud-frames";
import { workspaceReadDenied } from "@/lib/workspace-access";
import type { FeedDetail } from "@/lib/home-feed";

const postSettingsSections = [
  { id: "post-settings-evidence", label: "Source evidence" },
  { id: "post-settings-analysis", label: "Analysis & history" },
  { id: "post-settings-processing", label: "Processing" },
] as const;

function demoDetailToSource(sourceId: string, feedDetail?: FeedDetail) {
  return {
    _id: sourceId,
    kind: "url",
    state: "ready",
    generation: 1,
    updatedAt: 0,
    title: feedDetail?.title ?? "Saved post",
    url: feedDetail?.url,
    text: feedDetail?.caption ?? feedDetail?.summary ?? "",
    originalText: feedDetail?.caption ?? feedDetail?.summary ?? "",
    analysis: {
      summary: feedDetail?.summary ?? "",
      warnings: [],
      insights: (feedDetail?.insights ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        claim: item.claim,
        evidence: item.frame
          ? [{ kind: "frame", id: item.frame.id, startMs: item.frame.timeMs }]
          : [],
      })),
    },
  };
}

export function HomePostAdvancedSettings({
  sourceId,
  organizationId,
  open,
  onOpenChange,
  demo,
  readOnly,
  call,
  demoDetail,
  onRefresh,
}: {
  sourceId: string;
  organizationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  demo: boolean;
  readOnly: boolean;
  call: (operation: string, args: unknown) => Promise<any>;
  demoDetail?: FeedDetail;
  onRefresh: () => void;
}) {
  const [detail, setDetail] = useState<any>(() =>
    demo ? demoDetailToSource(sourceId, demoDetail) : null,
  );
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [analysisOptionsMounted, setAnalysisOptionsMounted] = useState(false);
  const [viewFrame, setViewFrame] = useState<string>();
  const [cloudRequestError, setCloudRequestError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (demo) {
      setDetail(demoDetailToSource(sourceId, demoDetail));
      setLoading(false);
      setError("");
      return;
    }
    const abort = new AbortController();
    setLoading((current) => (!detail ? true : current));
    setError("");
    fetch(
      `/api/source/${encodeURIComponent(sourceId)}?organizationId=${encodeURIComponent(organizationId)}`,
      {
        cache: "no-store",
        credentials: "same-origin",
        signal: abort.signal,
      },
    )
      .then(async (response) => {
        if (abort.signal.aborted) return;
        if (workspaceReadDenied(response) || response.status === 404) {
          setError("This post is unavailable.");
          setDetail(null);
          return;
        }
        if (
          !response.ok ||
          !response.headers.get("content-type")?.includes("application/json")
        ) {
          throw new Error("Source unavailable");
        }
        const next = await response.json();
        if (!abort.signal.aborted) {
          setDetail(next);
          setError("");
        }
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          setError("Could not load post settings. Try again in a moment.");
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
    // Reload when opened, when target post changes, or after an explicit refresh.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sourceId, organizationId, demo, reloadCount]);

  const handleRefresh = () => {
    setReloadCount((count) => count + 1);
    onRefresh();
  };

  const focusPostSetting = (targetId: string) => {
    const element = document.getElementById(targetId);
    if (!element) return;
    if (element instanceof HTMLDetailsElement) element.open = true;
    const summary =
      element instanceof HTMLDetailsElement
        ? element.querySelector<HTMLElement>("summary")
        : null;
    (summary ?? element).focus({ preventScroll: false });
    element.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const retentionTime = Date.now();
  const savedFrames = detail ? sourceEvidenceFrames(detail, retentionTime) : [];
  const untimedImages =
    (savedFrames.length > 0 &&
      savedFrames.every((frame: any) => frame.mediaKind === "image")) ||
    (detail?.coverage === "visual_only" &&
      savedFrames.length > 1 &&
      savedFrames.every((frame: any) => frame.startMs === 0));
  const imageLabel = (frameId: string) => {
    const position = savedFrames.findIndex((frame: any) => frame.id === frameId);
    return position < 0 ? "Image" : `Image ${position + 1}`;
  };
  const sourceInsights = detail?.analysis?.insights ?? [];
  const insights = sourceInsights.map((insight: any) => ({
    ...insight,
    evidence: (insight.evidence ?? []).map((ref: any) =>
      cloudCitationForDisplay(detail, ref, retentionTime),
    ),
  }));
  const sourceRevision = detail
    ? `${detail.generation ?? 0}:${detail.updatedAt ?? 0}:${detail.analysisSelectionRevision ?? 0}:${detail.pendingAnalysisAttemptId ?? ""}:${detail.pendingAnalysisAttemptState ?? ""}:${detail.analysisVersion?.id ?? ""}`
    : `${sourceId}:0`;

  return (
    <>
      <SettingsPanel
        title="Advanced settings"
        triggerLabel="Advanced settings"
        dialogId="post-settings"
        variant="post"
        trigger={false}
        open={open}
        onOpenChange={onOpenChange}
      >
        {loading && !detail ? (
          <LibrarySkeleton kind="page" rows={3} />
        ) : error && !detail ? (
          <ErrorState
            title="Advanced settings unavailable"
            detail={error}
            onRetry={() => setReloadCount((count) => count + 1)}
          />
        ) : detail ? (
          <>
            <nav
              className="post-settings-index"
              aria-label="Post settings sections"
            >
              {postSettingsSections.map(({ id, label }) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => focusPostSetting(id)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <PostSourceEvidence
              detail={detail}
              demo={demo}
              ready={!loading}
              savedFrames={savedFrames}
              insights={insights}
              untimedImages={untimedImages}
              imageLabel={imageLabel}
              onViewFrame={setViewFrame}
            />
            <section
              className="post-settings-group"
              id="post-settings-analysis"
              tabIndex={-1}
              aria-label="Analysis and history"
            >
              <h3>Analysis and history</h3>
              {!demo && !loading && !readOnly && detail.kind === "url" && (
                <details
                  id="post-managed-analysis"
                  tabIndex={-1}
                  onToggle={(event) => {
                    if (event.currentTarget.open)
                      setAnalysisOptionsMounted(true);
                  }}
                >
                  <summary>
                    {detail.state === "ready"
                      ? "Analyze a new version"
                      : "VibeScroll credit analysis"}
                  </summary>
                  {analysisOptionsMounted && (
                    <PreparedAnalysisControl
                      key={sourceId}
                      sourceId={sourceId}
                      ready={detail.state === "ready"}
                      revision={sourceRevision}
                      showAvailability
                      disabled={
                        readOnly ||
                        busy ||
                        detail.personalAnalysis?.state === "unknown" ||
                        detail.personalMedia?.state === "unknown" ||
                        ["queued", "running", "unknown"].includes(
                          detail.pendingAnalysisAttemptState,
                        ) ||
                        ["processing", "queued"].includes(detail.state)
                      }
                      call={call}
                      onChange={handleRefresh}
                    />
                  )}
                </details>
              )}
              {!demo &&
                !loading &&
                detail.state === "ready" &&
                (isCloudObservedMedia(detail.orderedMedia?.post) ||
                  detail.preparedService ||
                  detail.sharedCloud) && (
                  <AnalysisHistory
                    key={sourceId}
                    sourceId={sourceId}
                    revision={sourceRevision}
                    disabled={readOnly || busy}
                    reanalysisDisabled={!detail.workCloudMediaEnabled}
                    recommendationMode={detail.sharedCloud?.selectionMode}
                    call={call}
                    onChange={handleRefresh}
                  />
                )}
              <details className="source-notes">
                <summary>Analysis notes</summary>
                {!!detail.analysis?.warnings?.length && (
                  <section aria-label="Analysis limitations">
                    <h3>Limitations and uncertainty</h3>
                    <ul>
                      {detail.analysis.warnings.map(
                        (warning: string, index: number) => (
                          <li key={index}>{warning}</li>
                        ),
                      )}
                    </ul>
                  </section>
                )}
                <p>
                  {detail.createdAt
                    ? `Captured ${new Date(detail.createdAt).toLocaleString()}.`
                    : demo
                      ? "Synthetic example."
                      : "Added date unavailable."}
                  {detail.originalSavedAt
                    ? ` Original save date supplied by the import: ${new Date(detail.originalSavedAt).toLocaleString()}.`
                    : " Original save date unknown."}{" "}
                  {detail.publishedAt
                    ? `Post published ${new Date(detail.publishedAt).toLocaleString()}.`
                    : "Post publication date unavailable."}
                </p>
              </details>
            </section>
            <section
              className="post-settings-group"
              id="post-settings-processing"
              tabIndex={-1}
              aria-label="Processing"
            >
              <h3>Processing</h3>
              {!demo && !loading && (
                <SourceAcquisitionPanel
                  source={detail}
                  call={call}
                  readOnly={readOnly}
                  onAnalyze={() => focusPostSetting("post-processing-options")}
                />
              )}
              {detail.assistantIntake && (
                <AssistantIntakeStatus
                  key={`${sourceId}:${detail.state}`}
                  sourceId={sourceId}
                  demo={demo}
                  call={call}
                />
              )}
              <div className="panel" id="post-processing-options" tabIndex={-1}>
                {detail.processingReceipt && (
                  <details>
                    <summary>
                      Cloud · {detail.processingReceipt.chargedCredits} credits ·{" "}
                      {Math.round(
                        (detail.processingReceipt.completedAt -
                          detail.processingReceipt.startedAt) /
                          1000,
                      )}
                      s
                    </summary>
                    <p>
                      Model: {detail.processingReceipt.model}. Funded by your
                      VibeScroll allowance.
                    </p>
                    <p>
                      Inference estimate:{" "}
                      {new Intl.NumberFormat("en", {
                        style: "currency",
                        currency: "EUR",
                        minimumFractionDigits: 4,
                        maximumFractionDigits: 4,
                      }).format(
                        detail.processingReceipt.inferenceMicros / 1000000,
                      )}
                      . This includes a conservative currency and tax provision;
                      it is not a provider invoice. Cloud preparation used{" "}
                      {detail.processingReceipt.computeCredits} processing
                      credits.
                    </p>
                    <p>
                      {detail.processingReceipt.inputTokens.toLocaleString()}{" "}
                      input tokens ·{" "}
                      {detail.processingReceipt.outputTokens.toLocaleString()}{" "}
                      output tokens, including thinking.
                    </p>
                    {detail.processingReceipt.reusedMedia && (
                      <p>Previously prepared speech and frames were reused.</p>
                    )}
                  </details>
                )}
                {detail.speechProvenance && (
                  <details>
                    <summary>Transcription details</summary>
                    <p>
                      {detail.speechProvenance.model} ·{" "}
                      {detail.speechProvenance.language || "Language uncertain"}{" "}
                      · approximate timestamps
                    </p>
                    {detail.speechProvenance.uncertainty && (
                      <p>{detail.speechProvenance.uncertainty}</p>
                    )}
                  </details>
                )}
                {(detail.workCloudTextEnabled || detail.workCloudMediaEnabled) &&
                  !detail.publicImportId &&
                  ((detail.workCloudTextEnabled &&
                    (detail.kind === "text" || detail.currentRevisionId)) ||
                    (detail.workCloudMediaEnabled &&
                      detail.kind === "url" &&
                      !detail.currentRevisionId)) &&
                  !["ready", "processing"].includes(detail.state) &&
                  (detail.state !== "queued" || detail.workCloudRetryEligible) &&
                  detail.kind === "url" &&
                  detail.workCloudLinkSetup?.monitorReady &&
                  (detail.workCloudRetryEligible ||
                    (detail.generation === 0 &&
                      !detail.personalAnalysis &&
                      !detail.personalMedia?.runId &&
                      !detail.workCloudSaveIntent)) && (
                    <section className="panel">
                      <h3>ChatGPT Work Cloud</h3>
                      <button
                        className="primary"
                        disabled={
                          readOnly || loading || busy || Boolean(cloudRequestError)
                        }
                        onClick={async () => {
                          setCloudRequestError("");
                          setBusy(true);
                          try {
                            await call(
                              detail.workCloudRetryEligible
                                ? "retrySavedWorkCloud"
                                : "analyzeSavedWorkCloud",
                              detail.workCloudRetryEligible
                                ? {
                                    sourceId,
                                    generation: detail.generation,
                                    revision: detail.updatedAt,
                                    key: crypto.randomUUID(),
                                  }
                                : { sourceId },
                            );
                            handleRefresh();
                          } catch {
                            setCloudRequestError(
                              "The Cloud request was not confirmed. Check setup and the existing post before trying again.",
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        {detail.workCloudRetryEligible
                          ? detail.workCloudLinkSetup.serverPrepared
                            ? "Retry with subscription (up to 1 credit)"
                            : "Retry using Cloud defaults"
                          : "Analyze using Cloud defaults"}
                      </button>
                    </section>
                  )}
                {detail.personalAnalysis?.executor === "work_cloud" &&
                  ["queued", "running"].includes(
                    detail.personalAnalysis.state,
                  ) && (
                    <section className="panel">
                      <h3>Work Cloud request</h3>
                      <p>State: {detail.personalAnalysis.state}.</p>
                      <button
                        className="secondary"
                        disabled={readOnly || loading || busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await call("cancelPersonalAnalysis", {
                              id: sourceId,
                            });
                            handleRefresh();
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Revoke app access to this request
                      </button>
                    </section>
                  )}
                {(detail.error || cloudRequestError) && (
                  <p role="alert">{detail.error || cloudRequestError}</p>
                )}
                {!detail.processingReceipt &&
                  !detail.speechProvenance &&
                  !detail.error &&
                  !cloudRequestError &&
                  !(
                    detail.personalAnalysis?.executor === "work_cloud" &&
                    ["queued", "running"].includes(detail.personalAnalysis.state)
                  ) && (
                    <p className="fine">
                      Posts and AI analysis versions are preserved permanently
                      so you can compare versions reliably.
                    </p>
                  )}
              </div>
            </section>
          </>
        ) : null}
      </SettingsPanel>
      {viewFrame && (
        <EvidenceViewer
          key={viewFrame}
          frames={
            savedFrames.some((f: any) => f.id === viewFrame)
              ? savedFrames
              : [
                  {
                    id: viewFrame,
                    startMs:
                      insights
                        .flatMap((i: any) => i.evidence ?? [])
                        .find((e: any) => e.id === viewFrame)?.startMs ?? 0,
                  },
                ]
          }
          initialId={viewFrame}
          untimed={untimedImages}
          onClose={() => setViewFrame(undefined)}
        />
      )}
    </>
  );
}
