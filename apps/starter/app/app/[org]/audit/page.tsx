import { backend, api } from "@/lib/backend";
import Link from "next/link";
import { FileClock } from "lucide-react";
import {
  AccountPageFrame,
  AccountSection,
  AccountStatus,
} from "@/components/account-layout";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import { RefreshAccountSection } from "@/components/refresh-account-section";
import type { Id } from "../../../../../../convex/_generated/dataModel";

const date = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

const actionLabels: Record<string, string> = {
  "organization.created": "Created workspace",
  "organization.renamed": "Renamed workspace",
  "organization.team_created": "Created team workspace",
  "organization.private_created": "Created private library",
  "invitation.created": "Created invitation",
  "invitation.accepted": "Accepted invitation",
  "membership.owner": "Granted owner access",
  "membership.admin": "Granted admin access",
  "membership.member": "Granted member access",
  "membership.viewer": "Granted viewer access",
  "membership.remove": "Removed a member",
};

function actionLabel(action: string) {
  const words = action.replaceAll(/[._]/g, " ");
  return actionLabels[action] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams?: Promise<{ cursor?: string }>;
}) {
  const { org } = await params;
  const c = await backend();
  const organizationId = org as Id<"organizations">;
  const workspace = await c.query(api.organizations.details, {
    organizationId,
  });
  const canRead = ["owner", "admin"].includes(workspace.role);
  const local = await localSnapshotRequest();
  const cursor = (await searchParams)?.cursor;
  const page =
    canRead && !local
      ? await c
          .query(api.organizations.auditLogPage, {
            organizationId,
            paginationOpts: { cursor: cursor ?? null, numItems: 25 },
          })
          .catch(() => null)
      : null;
  const rows = page?.page;
  return (
    <AccountPageFrame
      title="Audit log"
      description={workspace.name}
      back={{ href: `/app/${org}/account`, label: "Account" }}
    >
      <AccountSection
        title="Recent workspace changes"
        description={workspace.private ? "Private library" : "Team workspace"}
        icon={FileClock}
        trailing={
          rows && (
            <AccountStatus>
              {rows.length} {rows.length === 1 ? "record" : "records"}
            </AccountStatus>
          )
        }
      >
        {rows?.length ? (
          <ul className="account-record-list">
            {rows.map((row) => (
              <li key={row._id}>
                <div className="account-member-copy">
                  <strong>{actionLabel(row.action)}</strong>
                  <span className="muted">
                    {row.actorName ?? "Unknown actor"}
                  </span>
                  <details className="account-inline-disclosure">
                    <summary>Event details</summary>
                    <dl className="account-record-details">
                      <dt>Event</dt>
                      <dd>
                        <code>{row.action}</code>
                      </dd>
                      {row.target && (
                        <>
                          <dt>Affected record</dt>
                          <dd>
                            <code>{row.target}</code>
                          </dd>
                        </>
                      )}
                    </dl>
                  </details>
                </div>
                <time dateTime={new Date(row.at).toISOString()}>
                  {date.format(row.at)} UTC
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {rows
              ? "No workspace changes recorded yet."
              : canRead
                ? "Audit activity is unavailable."
                : "Workspace owners and admins can view audit activity."}
          </p>
        )}
        {canRead &&
          !local &&
          !page &&
          (cursor ? (
            <Link
              className="button secondary"
              prefetch={false}
              href={`/app/${org}/audit`}
            >
              Latest activity
            </Link>
          ) : (
            <RefreshAccountSection label="Reload activity" />
          ))}
        {page && (cursor || !page.isDone) && (
          <nav aria-label="Audit pages" className="account-actions">
            {cursor && (
              <Link prefetch={false} href={`/app/${org}/audit`}>
                Latest activity
              </Link>
            )}
            {!page.isDone && (
              <Link
                className="button secondary"
                prefetch={false}
                href={`/app/${org}/audit?cursor=${encodeURIComponent(page.continueCursor)}`}
              >
                Older activity
              </Link>
            )}
          </nav>
        )}
      </AccountSection>
    </AccountPageFrame>
  );
}
