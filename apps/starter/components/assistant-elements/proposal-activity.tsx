"use client";

import { Sparkles } from "lucide-react";
import styles from "./proposal-artifact.module.css";

export function ProposalActivity({ label }: { label: string }) {
  return (
    <output className={styles.activity}>
      <span className={styles.activityMark} aria-hidden="true">
        <Sparkles size={19} />
      </span>
      <span>{label}</span>
      <span className={styles.activityDots} aria-hidden="true"><i /><i /><i /></span>
    </output>
  );
}
