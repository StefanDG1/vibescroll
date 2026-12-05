import { ClipboardCheck } from "lucide-react";
import { AccountSection, AccountStatus } from "./account-layout";
import { RefreshAccountSection } from "./refresh-account-section";
import { readLaunchChecks } from "../lib/launchproof";

export async function LaunchChecks({
  organizationId,
}: {
  organizationId: string;
}) {
  const status = await readLaunchChecks(organizationId);
  if (status.state === "disabled" || status.state === "hidden") {
    return (
      <AccountSection
        title="LaunchProof report unavailable"
        icon={ClipboardCheck}
        description="A workspace owner can review the setup below to connect reports."
      />
    );
  }
  return (
    <AccountSection
      title="Latest test report"
      icon={ClipboardCheck}
      trailing={
        "label" in status && (
          <AccountStatus
            tone={
              status.state === "available" &&
              status.summary.failed === 0 &&
              status.summary.unverified === 0
                ? "positive"
                : "attention"
            }
          >
            {status.label}
          </AccountStatus>
        )
      }
    >
      {status.state === "available" ? (
        <>
          <p>
            {status.summary.required} required checks · Uploaded{" "}
            <time dateTime={status.uploadedAt}>
              {new Intl.DateTimeFormat("en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              }).format(new Date(status.uploadedAt))}{" "}
              UTC
            </time>
          </p>
          <dl className="account-quote">
            <div>
              <dt>Passed</dt>
              <dd>{status.summary.passed}</dd>
            </div>
            <div>
              <dt>Failed</dt>
              <dd>{status.summary.failed}</dd>
            </div>
            <div>
              <dt>Unverified</dt>
              <dd>{status.summary.unverified}</dd>
            </div>
          </dl>
          <details className="account-disclosure">
            <summary>Report details</summary>
            <dl className="account-record-details">
              <dt>Environment</dt>
              <dd>{status.environmentId}</dd>
              <dt>Target</dt>
              <dd>{status.targetOrigin}</dd>
              <dt>Commit</dt>
              <dd>{status.testedCommit ?? "Unavailable"}</dd>
              <dt>Deployment</dt>
              <dd>{status.testedDeploymentId ?? "Unavailable"}</dd>
              <dt>Retained until, UTC</dt>
              <dd>
                <time dateTime={status.retainedUntil}>
                  {status.retainedUntil}
                </time>
              </dd>
              <dt>Fetched, UTC</dt>
              <dd>
                <time dateTime={status.fetchedAt}>{status.fetchedAt}</time>
              </dd>
              <dt>Executed in</dt>
              <dd>
                {status.execution === "customer_ci"
                  ? "Customer CI"
                  : "Local tooling"}
              </dd>
            </dl>
            {status.limitations.length > 0 && (
              <ul className="muted">
                {status.limitations.map((limit) => (
                  <li key={limit}>{limit}</li>
                ))}
              </ul>
            )}
          </details>
          <a
            className="button secondary"
            href={status.reportUrl}
            rel="noreferrer"
          >
            Open report in LaunchProof
          </a>
        </>
      ) : (
        <>
          <p className="muted">
            {status.state === "missing"
              ? "Upload a sanitized report from an approved local or CI run to see its results here."
              : "An owner can review the workspace mapping and summary token in the application server settings."}
          </p>
          <RefreshAccountSection label="Refresh report" />
        </>
      )}
    </AccountSection>
  );
}
