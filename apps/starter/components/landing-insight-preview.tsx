"use client";

import Link from "next/link";
import { Bookmark, ArrowUpRight, FolderGit2 } from "lucide-react";
import { useId, useState } from "react";
import { InsightCardControl } from "./insight-card-control";
import styles from "./landing-insight-preview.module.css";

// Authored demonstration only. No account, evidence, player or processing calls.
const insights = [
  {
    title: "Show an example before setup",
    icon: "lightbulb" as const,
    detail:
      "Let someone explore a useful result before asking them to connect a project.",
  },
  {
    title: "Keep the next step optional",
    icon: "workflow" as const,
    detail:
      "Offer a clear way to start fresh. Connecting a project can come later.",
  },
];

export function LandingInsightPreview() {
  const id = useId();
  const [expanded, setExpanded] = useState<number | null>(0);
  return (
    <figure
      className={styles.preview}
      aria-label="Saved post to project example"
    >
      <figcaption className={styles.caption}>
        <span>From post to proposal</span>
        <small>Synthetic example</small>
      </figcaption>
      <div className={styles.source}>
        <div className={styles.post}>
          <span className={styles.sourceIcon}>
            <Bookmark size={18} aria-hidden="true" />
          </span>
          <div>
            <p className={styles.stage}>Saved post</p>
            <blockquote>
              “Show an editable example before asking someone to connect a
              project.”
            </blockquote>
          </div>
        </div>
      </div>
      <div className={styles.insights} aria-label="Example insights">
        {insights.map((insight, index) => (
          <div className={styles.card} key={insight.title}>
            <InsightCardControl
              title={insight.title}
              icon={insight.icon}
              expanded={expanded === index}
              aria-controls={`${id}-insight-${index}`}
              onClick={() => setExpanded(expanded === index ? null : index)}
            >
              <div
                className={styles.detail}
                id={`${id}-insight-${index}`}
                hidden={expanded !== index}
              >
                <p>{insight.detail}</p>
              </div>
            </InsightCardControl>
          </div>
        ))}
      </div>
      <div className={styles.project}>
        <FolderGit2 size={19} aria-hidden="true" />
        <div>
          <p className={styles.stage}>Project proposal</p>
          <strong>Try an editable example in Demo Planner</strong>
        </div>
        <Link
          className={styles.example}
          href="/example"
          aria-label="Review the full example project proposal"
        >
          Review <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </figure>
  );
}
