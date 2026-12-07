"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { ChevronRight, FileText } from "lucide-react";
import { PostThumbnail } from "./post-thumbnail";
import { InsightCardControl } from "./insight-card-control";
import styles from "./shared-post-list.module.css";

export function SharedPostRow({
  href,
  title,
  byline,
  detail,
  thumbnail,
  active = false,
  actions,
}: {
  href: string;
  title: string;
  byline?: string | null;
  detail?: string;
  thumbnail?: string | null;
  active?: boolean;
  actions?: ReactNode;
}) {
  return (
    <li
      className={
        actions ? `${styles.row} ${styles.rowWithActions}` : styles.row
      }
    >
      <Link
        href={href}
        prefetch={false}
        aria-current={active ? "page" : undefined}
      >
        {thumbnail ? (
          <PostThumbnail kind="url" candidates={[thumbnail]} />
        ) : (
          <span className={styles.icon} aria-hidden="true">
            <FileText size={18} />
          </span>
        )}
        <span className={styles.rowContent}>
          <strong>{title}</strong>
          {(byline || detail) && (
            <small>{[byline, detail].filter(Boolean).join(" · ")}</small>
          )}
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
      {actions && <div className={styles.rowActions}>{actions}</div>}
    </li>
  );
}

export function SharedInsightList({
  insights,
}: {
  insights: {
    id: string;
    title: string;
    claim: string;
    interpretation?: string;
    evidence: string[];
  }[];
}) {
  const [selected, setSelected] = useState<string>();
  const identifier = useId();
  return (
    <section className={styles.insights} aria-label="Insights">
      <h2>Insights</h2>
      {insights.length ? (
        <ul>
          {insights.map((insight, index) => {
            const expanded = selected === insight.id;
            const panelId = `${identifier}-${index}`;
            return (
              <li key={insight.id}>
                <InsightCardControl
                  title={insight.title}
                  icon="book"
                  expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setSelected(expanded ? undefined : insight.id)}
                />
                <div
                  id={panelId}
                  className={styles.insightDetail}
                  hidden={!expanded}
                >
                  <p>{insight.claim}</p>
                  {insight.interpretation && <p>{insight.interpretation}</p>}
                  {insight.evidence.length > 0 && (
                    <p className={styles.details}>
                      {insight.evidence.join(" · ")}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.details}>This version has no cited insights.</p>
      )}
    </section>
  );
}
