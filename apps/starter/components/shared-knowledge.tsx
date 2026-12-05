"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Library, UsersRound } from "lucide-react";
import { ErrorState } from "./assistant-elements/error-state";
import { PostInsightReader } from "./post-insight-reader";
import { SharedInsightList, SharedPostRow } from "./shared-post-list";
import { sharedEvidenceLabel } from "../lib/shared-evidence-label";
import styles from "./shared-post-list.module.css";

type SharedPost = {
  grantId: string;
  sourceId: string;
  title: string;
  state: string;
  generation: number;
  grantVersion: number;
  analysisVersionId?: string;
  expiresAt: number;
  sharedBy?: string | null;
};

type SharedDetail = SharedPost & {
  coverage: string;
  insights: { id: string; title: string; claim: string; evidence: Parameters<typeof sharedEvidenceLabel>[0][] }[];
};

export function SharedKnowledge({
  organizationId,
  workspaceName,
  initial,
  initialDetail,
  initialError,
  catalogHref,
  privateWorkspace = false,
}: {
  organizationId: string;
  workspaceName?: string;
  initial?: { items: SharedPost[]; next: string | null };
  initialDetail?: SharedDetail;
  initialError?: string;
  catalogHref?: string;
  privateWorkspace?: boolean;
}) {
  const [items, setItems] = useState(initial?.items ?? []);
  const [next, setNext] = useState(initial?.next ?? null);
  const [detail, setDetail] = useState(initialDetail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const request = useRef<AbortController | null>(null);
  const demo = organizationId === "demo";
  const path = demo ? "/demo?view=shared&sampleShare=sample" : `/app/${organizationId}/shared`;
  useEffect(() => () => {
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Abort the active sequence on unmount.
    request.current?.abort();
  }, []);
  useEffect(() => {
    const expires = Math.min(...items.map((item) => item.expiresAt), detail?.expiresAt ?? Infinity);
    if (!Number.isFinite(expires)) return;
    const timer = setTimeout(() => {
      const current = Date.now();
      setItems((previous) => previous.filter((item) => item.expiresAt > current));
      if (detail && detail.expiresAt <= current) {
        setDetail(undefined);
        setError("Sharing for this post has expired.");
      }
    }, Math.min(2_147_483_647, Math.max(0, expires - Date.now())));
    return () => clearTimeout(timer);
  }, [items, detail]);

  async function page() {
    if (busy) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/product", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operation: "sharedKnowledge", args: { organizationId, cursor: next ?? undefined } }),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.redirected || [401, 403, 404].includes(response.status)) {
        setItems([]);
        setDetail(undefined);
        setNext(null);
        setError("Shared posts are unavailable to this workspace.");
        return;
      }
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json"))
        throw new Error("Could not load additional shared posts.");
      const value = (await response.json()).result as { items: SharedPost[]; next: string | null };
      if (controller.signal.aborted) return;
      setItems((previous) => [...new Map([...previous, ...value.items].map((item) => [`${item.grantId}:${item.sourceId}`, item])).values()]);
      setNext(value.next);
    } catch (issue) {
      if (!controller.signal.aborted)
        setError(issue instanceof Error ? issue.message : "Could not load shared posts.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <section className="shared-library" aria-label="Shared posts">
      {error && (
        <ErrorState
          title="Shared posts unavailable"
          detail={error}
          action={next && !initialError ? <button type="button" className="button secondary" onClick={() => void page()}>Retry</button> : <Link href={path} prefetch={false}>Return to shared posts</Link>}
        />
      )}
      {!detail && (Boolean(items.length) || Boolean(next)) && (
        <p className={styles.visibility}>
          Shared with {workspaceName || "this workspace"}.
        </p>
      )}
      {busy && <output className="shared-status">Loading shared posts…</output>}
      {!busy && !error && !items.length && !next && !detail && (
        <div className="shared-empty">
          <span className={styles.emptyIcon} aria-hidden="true">
            {catalogHref ? <Library size={22} /> : <UsersRound size={22} />}
          </span>
          <h2>{privateWorkspace ? "Explore shared analyses" : "No shared posts yet"}</h2>
          <p>{privateWorkspace
            ? "Team shares appear in team workspaces. Open the Catalog to browse shared analyses."
            : `Posts teammates share with ${workspaceName || "this workspace"} will appear here.`}</p>
          <div className={styles.emptyActions}>
            {catalogHref && <Link className="button secondary" href={catalogHref} prefetch={false}>Open Catalog</Link>}
            {!privateWorkspace && (
              <Link className={catalogHref ? styles.emptySecondary : "button secondary"} href={demo ? "/demo?view=posts" : `/app/${organizationId}/posts`} prefetch={false}>
                Browse your posts
              </Link>
            )}
          </div>
        </div>
      )}
      {!!items.length && (
        <ul className={styles.list}>
          {items.map((item) => (
            <SharedPostRow
              key={`${item.grantId}:${item.sourceId}`}
              href={demo ? "/demo?view=shared&sampleShare=detail" : `${path}?grant=${encodeURIComponent(item.grantId)}&source=${encodeURIComponent(item.sourceId)}`}
              title={item.title}
              byline={item.sharedBy ? `Shared by ${item.sharedBy}` : undefined}
              detail={item.state === "ready" ? "With insights" : "Saved post"}
              active={detail?.sourceId === item.sourceId}
            />
          ))}
        </ul>
      )}
      {next && !error && (
        <button type="button" className="button secondary" disabled={busy} onClick={() => void page()}>
          More shared posts
        </button>
      )}
      {detail && (
        <PostInsightReader
          sourceAction={null}
          sourcePreview={(
            <div className={styles.subject}>
              <h2>{detail.title}</h2>
              <p className={styles.visibility}>{detail.sharedBy ? `Shared by ${detail.sharedBy} with ` : "Shared with "}{workspaceName || "this workspace"}.</p>
              <details>
                <summary>Shared version</summary>
                <p className={styles.details}>
                  Share version {detail.grantVersion} · Source generation {detail.generation}
                  {detail.coverage && <> · {detail.coverage.replaceAll("_", " ")}</>}
                </p>
              </details>
              <Link href={path} prefetch={false}>Back to shared posts</Link>
            </div>
          )}
        >
          <SharedInsightList insights={detail.insights.map((insight) => ({
            ...insight,
            evidence: insight.evidence.map(sharedEvidenceLabel),
          }))} />
        </PostInsightReader>
      )}
    </section>
  );
}
