"use client";

import { FileText, GitBranch, Sparkles } from "lucide-react";
import styles from "./proposal-artifact.module.css";

export function ProposalActivity({ label }: { label: string }) {
  return (
    <output className={styles.activity}>
      <span className={styles.activityIcons} aria-hidden="true">
        <FileText size={15} />
        <Sparkles size={16} />
        <GitBranch size={15} />
      </span>
      <span>{label}</span>
    </output>
  );
}
