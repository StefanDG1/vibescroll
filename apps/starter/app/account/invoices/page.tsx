import Link from "next/link";
import { Download, ReceiptText } from "lucide-react";
import { backend, api } from "@/lib/backend";
import { ActionForm } from "@/components/action-form";
import {
  AccountPageFrame,
  AccountSection,
  AccountStatus,
} from "@/components/account-layout";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import { RefreshAccountSection } from "@/components/refresh-account-section";
import { recordInvoiceReceipt } from "@/app/actions";
export const metadata = { robots: { index: false, follow: false } };

const date = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string; state?: string }>;
}) {
  const local = await localSnapshotRequest();
  const c = await backend();
  const access = local
    ? null
    : await c.query(api.invoiceOperations.status, {}).catch(() => undefined);
  const back = { href: "/account", label: "Profile" };
  if (access === undefined) {
    return (
      <AccountPageFrame title="Invoice reporting" back={back}>
        <AccountSection title="Invoice access unavailable" icon={ReceiptText}>
          <RefreshAccountSection label="Check access again" />
        </AccountSection>
      </AccountPageFrame>
    );
  }
  if (!access?.allowed)
    return (
      <AccountPageFrame title="Invoice reporting" back={back}>
        <AccountSection
          title="Invoice operator access required"
          description="This queue is available to authorized invoice operators."
          icon={ReceiptText}
        />
      </AccountPageFrame>
    );
  const { cursor, state } = await searchParams;
  const queue = await c
    .query(api.invoiceOperations.queue, {
      paginationOpts: { cursor: cursor ?? null, numItems: 20 },
    })
    .catch(() => null);
  if (!queue) {
    return (
      <AccountPageFrame title="Invoice reporting" back={back}>
        <AccountSection title="Invoice queue unavailable" icon={ReceiptText}>
          {cursor ? (
            <Link
              className="button secondary"
              prefetch={false}
              href="/account/invoices"
            >
              Open first page
            </Link>
          ) : (
            <RefreshAccountSection label="Reload queue" />
          )}
        </AccountSection>
      </AccountPageFrame>
    );
  }
  const view = state === "pending" || state === "recorded" ? state : "all";
  const pending = queue.page.filter((task) => task.state !== "submitted");
  const recorded = queue.page.filter((task) => task.state === "submitted");
  const rows =
    view === "pending"
      ? pending
      : view === "recorded"
        ? recorded
        : [...pending, ...recorded];
  const queueUrl = (page?: string, filter = view) => {
    const query = new URLSearchParams();
    if (page) query.set("cursor", page);
    if (filter !== "all") query.set("state", filter);
    return `/account/invoices${query.size ? `?${query}` : ""}`;
  };
  return (
    <AccountPageFrame
      title="Invoice reporting"
      description={
        queue.mode === "test"
          ? "Sandbox billing records"
          : "Live billing records"
      }
      back={back}
    >
      <AccountSection title="Invoice queue" icon={ReceiptText}>
        <nav
          className="account-actions account-queue-filters"
          aria-label="Filter invoices on this page"
        >
          {(
            [
              ["all", "All", queue.page.length],
              ["pending", "Awaiting reference", pending.length],
              ["recorded", "Recorded", recorded.length],
            ] as const
          ).map(([key, label, count]) => (
            <Link
              key={key}
              href={queueUrl(cursor, key)}
              prefetch={false}
              aria-current={key === view ? "page" : undefined}
            >
              {label} <span>{count}</span>
            </Link>
          ))}
        </nav>
        {rows.length === 0 && <p>No matching invoice records on this page.</p>}
      </AccountSection>
      {rows.map((task) => (
        <AccountSection
          key={task._id}
          title={`Invoice ${task.invoiceId}`}
          trailing={
            <AccountStatus
              tone={
                task.state === "submitted"
                  ? "positive"
                  : task.dueAt < queue.observedAt
                    ? "attention"
                    : "neutral"
              }
            >
              {task.state === "submitted"
                ? "Reference recorded"
                : task.dueAt < queue.observedAt
                  ? "Overdue"
                  : "Awaiting reference"}
            </AccountStatus>
          }
        >
          <p>
            Due{" "}
            <time dateTime={new Date(task.dueAt).toISOString()}>
              {date.format(task.dueAt)} UTC
            </time>
          </p>
          <div className="account-actions">
            <a href={`/api/accounting/${task._id}`} download>
              Download accountant record
            </a>
            <a
              href={`https://dashboard.stripe.com/${queue.mode === "test" ? "test/" : ""}invoices/${encodeURIComponent(task.invoiceId)}`}
              rel="noreferrer"
            >
              Inspect source invoice in Stripe
            </a>
          </div>
          <details className="account-inline-disclosure">
            <summary>Record details</summary>
            <dl className="account-record-details">
              <dt>Task</dt>
              <dd>
                <code>{task._id}</code>
              </dd>
              <dt>Workspace</dt>
              <dd>
                <code>{task.organizationId}</code>
              </dd>
            </dl>
          </details>
          {task.receipt ? (
            <p>Recorded reference: {task.receipt}</p>
          ) : (
            <ActionForm
              action={recordInvoiceReceipt}
              label="Record submission reference"
              pendingLabel="Recording reference…"
            >
              <input type="hidden" name="invoiceTaskId" value={task._id} />
              <label>
                Submission receipt reference
                <input
                  name="receipt"
                  required
                  minLength={10}
                  maxLength={999}
                  autoComplete="off"
                />
              </label>
              <p>
                You may need to sign in again before recording a reference. Use
                evidence supplied by the accountant after submission.
              </p>
            </ActionForm>
          )}
        </AccountSection>
      ))}
      {(cursor || !queue.isDone) && (
        <nav className="account-actions" aria-label="Invoice pages">
          {cursor && (
            <Link prefetch={false} href={queueUrl()}>
              First page
            </Link>
          )}
          {!queue.isDone && (
            <Link
              className="button secondary"
              href={queueUrl(queue.continueCursor)}
              prefetch={false}
            >
              Next page
            </Link>
          )}
        </nav>
      )}
      <AccountSection
        title="Provider settlements"
        description="Download the month’s balance movements, provider fees and payout references for your accountant."
        icon={Download}
      >
        <form
          action="/api/accounting/settlements"
          method="get"
          className="account-actions"
        >
          <label>
            Accounting month
            <input
              type="month"
              name="month"
              required
              defaultValue={new Date(queue.observedAt)
                .toISOString()
                .slice(0, 7)}
              max={new Date(queue.observedAt).toISOString().slice(0, 7)}
            />
          </label>
          <button type="submit" className="secondary">
            Download settlement record
          </button>
        </form>
        <p className="fine">
          A recent sign-in is required. Managed Payments customer invoices come
          from the transaction merchant.
        </p>
      </AccountSection>
      <details className="account-disclosure">
        <summary>Reporting workflow</summary>
        <p>
          Submit applicable invoices through the accountant’s Oblio workflow.
          Use this queue to record the reference afterward. Reconcile
          corrections with the accountant and retain the original record.
        </p>
      </details>
    </AccountPageFrame>
  );
}
