import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  Clock,
  GitMerge,
  GitPullRequest,
  XCircle,
} from "lucide-react";
import {
  githubWorkUrl,
  observationTime,
  proposalWorkView,
  type ProposalWorkHandoff,
} from "../lib/proposal-work-observations";
import styles from "./proposal-work-observations.module.css";

function ObservedTime({ at }: { at: number }) {
  const iso = observationTime(at);
  return iso ? (
    <time dateTime={iso}>{iso.replace("T", " ").replace(".000Z", " UTC")}</time>
  ) : null;
}

function checkTone(conclusion: string) {
  if (["success", "neutral", "skipped"].includes(conclusion)) return "pass";
  if (["failure", "timed_out", "action_required", "cancelled"].includes(conclusion)) return "fail";
  return "pending";
}

export function ProposalWorkObservations({
  handoff,
}: {
  handoff?: ProposalWorkHandoff | null;
}) {
  const { issue, pullRequests, reports } = proposalWorkView(handoff);
  if (!issue && !pullRequests.length && !reports.length) return null;
  const issueUrl = issue ? githubWorkUrl(issue.url, "issues") : null;
  const hasLiveGitHub = Boolean(pullRequests.length || issue);
  return (
    <div className={styles.shell} data-work-observations>
      {hasLiveGitHub && (
        <div className={styles.liveStrip}>
          {pullRequests.map((pr) => {
            const url = githubWorkUrl(pr.url, "pull");
            const stateTone =
              pr.state === "merged"
                ? "merged"
                : pr.state === "open"
                  ? "open"
                  : "closed";
            return (
              <div className={styles.prRow} key={pr.pullRequestId}>
                <div className={styles.prMain}>
                  <span className={styles.prBadge} data-state={stateTone}>
                    {pr.state === "merged" ? (
                      <GitMerge size={13} aria-hidden="true" />
                    ) : (
                      <GitPullRequest size={13} aria-hidden="true" />
                    )}
                    {pr.state === "unknown" ? "PR status pending" : pr.state}
                  </span>
                  {url ? (
                    <a
                      className={styles.prLink}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      PR #{pr.number}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <strong className={styles.prTitle}>PR #{pr.number}</strong>
                  )}
                  <code className={styles.sha}>{pr.headSha.slice(0, 8)}</code>
                </div>
                {pr.checks.length > 0 && (() => {
                  const passed = pr.checks.filter((c) => checkTone(c.conclusion) === "pass").length;
                  const failed = pr.checks.filter((c) => checkTone(c.conclusion) === "fail").length;
                  const pending = pr.checks.length - passed - failed;
                  const tone = failed > 0 ? "fail" : pending > 0 ? "pending" : "pass";
                  const parts = [
                    passed ? `${passed} passed` : null,
                    failed ? `${failed} failed` : null,
                    pending ? `${pending} pending` : null,
                  ].filter(Boolean);
                  return (
                    <span className={styles.checkSummary} data-tone={tone}>
                      {tone === "pass" ? (
                        <CheckCircle2 size={12} aria-hidden="true" />
                      ) : tone === "fail" ? (
                        <XCircle size={12} aria-hidden="true" />
                      ) : (
                        <Clock size={12} aria-hidden="true" />
                      )}
                      <span>{parts.join(" · ")}</span>
                    </span>
                  );
                })()}
              </div>
            );
          })}
          {issue && !pullRequests.length && (
            <div className={styles.prRow}>
              <div className={styles.prMain}>
                <span className={styles.prBadge} data-state={issue.state === "closed" ? "closed" : "open"}>
                  <CircleDot size={13} aria-hidden="true" />
                  {issue.state === "unknown" ? "status pending" : issue.state}
                </span>
                {issueUrl ? (
                  <a
                    className={styles.prLink}
                    href={issueUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Issue #{issue.number}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <strong className={styles.prTitle}>Issue #{issue.number}</strong>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <details className={styles.observations}>
        <summary>Work updates</summary>
        <div className={styles.content}>
          {issue && (
            <div className={styles.item}>
              <strong>GitHub observed</strong>
              <p>
                {issueUrl ? (
                  <a href={issueUrl} target="_blank" rel="noopener noreferrer">
                    Issue #{issue.number}
                  </a>
                ) : (
                  `Issue #${issue.number}`
                )}{" "}
                ·{" "}
                {issue.state === "unknown"
                  ? "state needs confirmation"
                  : issue.state}
              </p>
              <small>
                Observed <ObservedTime at={issue.observedAt} />
                {!issue.bodyMatchesFrozen &&
                  " · Issue body changed from the approved handoff"}
              </small>
            </div>
          )}
          {pullRequests.map((pr) => {
            const url = githubWorkUrl(pr.url, "pull");
            return (
              <div className={styles.item} key={pr.pullRequestId}>
                <strong>GitHub observed</strong>
                <p>
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      PR #{pr.number}
                    </a>
                  ) : (
                    `PR #${pr.number}`
                  )}{" "}
                  ·{" "}
                  {pr.state === "unknown" ? "state needs confirmation" : pr.state}
                </p>
                <small>
                  Head <code>{pr.headSha.slice(0, 12)}</code> · Observed{" "}
                  <ObservedTime at={pr.observedAt} />
                </small>
                {pr.checks.length ? (
                  <ul
                    className={styles.checks}
                    aria-label={`Observed checks for PR ${pr.number}`}
                  >
                    {pr.checks.map((check) => (
                      <li
                        key={`${check.appId}:${check.checkRunId}:${check.headSha}`}
                      >
                        Check #{check.checkRunId} ·{" "}
                        {check.conclusion.replaceAll("_", " ")} · App{" "}
                        {check.appId} · <code>{check.headSha.slice(0, 12)}</code>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No check results observed for this PR.</p>
                )}
              </div>
            );
          })}
          {reports.map((report) => (
            <div className={styles.item} key={report.key}>
              <strong>Assistant reported · {report.status}</strong>
              <p>{report.summary.slice(0, 2000)}</p>
              <small>
                Reported <ObservedTime at={report.reportedAt} />
              </small>
            </div>
          ))}
          <p className={styles.notice}>
            Each check result covers its recorded run and commit. Reported
            completion and merge observations need separate evidence of benefit.
          </p>
        </div>
      </details>
    </div>
  );
}
