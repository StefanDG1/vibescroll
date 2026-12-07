import { backend, api } from "@/lib/backend";
import { LockKeyhole, MailPlus, Users } from "lucide-react";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { ActionForm } from "@/components/action-form";
import { inviteMember, changeMember, revokeInvite } from "@/app/actions";
import { Input, Label, Select, Button } from "@companynerve/ui";
import Link from "next/link";
import {
  AccountPageFrame,
  AccountSection,
  AccountStatus,
} from "@/components/account-layout";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import { RefreshAccountSection } from "@/components/refresh-account-section";

const inviteDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function displayInvitations<T extends { expiresAt: number }>(invitations: T[]) {
  const now = Date.now();
  return invitations
    .toSorted((a, b) => b.expiresAt - a.expiresAt)
    .map((invitation) => ({
      ...invitation,
      expired: invitation.expiresAt <= now,
    }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ org: string }>;
}) {
  const { org } = await params;
  const c = await backend(),
    organizationId = org as Id<"organizations">;
  const info = await c.query(api.organizations.details, { organizationId });
  const back = { href: `/app/${org}/account`, label: "Account" };
  if (info.private)
    return (
      <AccountPageFrame title="Team" description={info.name} back={back}>
        <AccountSection
          title="Private library"
          description="Only you can access this library. Use a team workspace when you want to work with others."
          icon={LockKeyhole}
        >
          <Button variant="outline" asChild>
            <Link prefetch={false} href="/app/workspaces">
              Browse workspaces
            </Link>
          </Button>
        </AccountSection>
      </AccountPageFrame>
    );
  const canManage = ["owner", "admin"].includes(info.role);
  if (!canManage || (await localSnapshotRequest()))
    return (
      <AccountPageFrame title="Team" description={info.name} back={back}>
        <AccountSection
          title="Members and invitations"
          description={
            canManage
              ? "Membership details are unavailable."
              : "Ask a workspace owner or admin to manage membership and invitations."
          }
          icon={Users}
          trailing={<AccountStatus>{info.role}</AccountStatus>}
        >
          <Button variant="outline" asChild>
            <Link prefetch={false} href={`/app/workspaces?from=${org}`}>
              Browse workspaces
            </Link>
          </Button>
        </AccountSection>
      </AccountPageFrame>
    );
  const [members, invitations] = await Promise.all([
    c.query(api.organizations.members, { organizationId }).catch(() => null),
    c
      .query(api.organizations.invitations, { organizationId })
      .catch(() => null),
  ]);
  const ownerCount =
    members?.filter((member) => member.role === "owner").length ?? 0;
  const inviteRows = invitations && displayInvitations(invitations);
  return (
    <AccountPageFrame title="Team" description={info.name} back={back}>
      <AccountSection
        title="Members"
        icon={Users}
        trailing={
          members && (
            <AccountStatus>
              {members.length} {members.length === 1 ? "member" : "members"}
            </AccountStatus>
          )
        }
      >
        {members ? (
          <ul className="account-record-list account-members">
            {members.map((m) => {
              const lastOwner = m.role === "owner" && ownerCount === 1;
              return (
                <li key={m.id}>
                  <div className="account-member-copy">
                    <strong>{m.name}</strong>
                    {m.email && <span className="muted">{m.email}</span>}
                    <AccountStatus>
                      {m.role === "owner"
                        ? "Owner"
                        : m.role === "admin"
                          ? "Admin"
                          : m.role === "member"
                            ? "Member"
                            : "Viewer"}
                    </AccountStatus>
                  </div>
                  {info.role === "owner" && lastOwner && (
                    <span className="muted fine">Only owner</span>
                  )}
                  {info.role === "owner" && !lastOwner && (
                    <details className="account-inline-disclosure">
                      <summary>
                        Change access{" "}
                        <span className="sr-only">for {m.name}</span>
                      </summary>
                      <ActionForm
                        action={changeMember}
                        label="Save role"
                        pendingLabel="Saving role…"
                      >
                        <input
                          type="hidden"
                          name="organizationId"
                          value={org}
                        />
                        <input type="hidden" name="membershipId" value={m.id} />
                        <label className="sr-only" htmlFor={m.id}>
                          Role for {m.name}
                        </label>
                        <Select id={m.id} name="role" defaultValue={m.role}>
                          <option value="member">Member</option>
                          <option value="viewer">Viewer</option>
                          <option value="admin">Admin</option>
                          <option value="owner">Owner</option>
                        </Select>
                      </ActionForm>
                      <details
                        className="account-inline-disclosure"
                        data-tone="danger"
                      >
                        <summary>Remove access</summary>
                        <p>{m.name} will lose access to this workspace.</p>
                        <ActionForm
                          action={changeMember}
                          label="Confirm removal"
                          pendingLabel="Removing access…"
                          danger
                        >
                          <input
                            type="hidden"
                            name="organizationId"
                            value={org}
                          />
                          <input
                            type="hidden"
                            name="membershipId"
                            value={m.id}
                          />
                          <input type="hidden" name="role" value="remove" />
                        </ActionForm>
                      </details>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="account-actions">
            <output>Member records are unavailable.</output>
            <RefreshAccountSection label="Refresh members" />
          </div>
        )}
        <details className="account-inline-disclosure">
          <summary>What each role can do</summary>
          <p>
            Viewers can read workspace records. Members can capture and review
            content. Admins can manage projects and invite members. Owners also
            manage billing and team roles.
          </p>
        </details>
      </AccountSection>
      <AccountSection
        title="Invite someone"
        description="Create a private invitation link. The recipient signs in with the verified address below."
        icon={MailPlus}
      >
        <ActionForm
          action={inviteMember}
          label="Create invitation"
          pendingLabel="Creating invitation…"
        >
          <input type="hidden" name="organizationId" value={org} />
          <div>
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              maxLength={254}
            />
          </div>
          <div>
            <Label htmlFor="role">Role</Label>
            <Select id="role" name="role">
              <option value="member">Member</option>
              <option value="viewer">Viewer</option>
              {info.role === "owner" && <option value="admin">Admin</option>}
            </Select>
          </div>
        </ActionForm>
      </AccountSection>
      <AccountSection title="Existing invitations">
        {inviteRows?.length ? (
          <ul className="account-record-list">
            {inviteRows.map((inv) => {
              const { expired } = inv;
              return (
                <li key={inv.id}>
                  <div className="account-member-copy">
                    <strong>{inv.email}</strong>
                    <span className="muted">
                      {inv.role} · {expired ? "Expired" : "Expires"}{" "}
                      <time dateTime={new Date(inv.expiresAt).toISOString()}>
                        {inviteDate.format(inv.expiresAt)}
                      </time>
                    </span>
                  </div>
                  {(info.role === "owner" || inv.role !== "admin") && (
                    <details className="account-inline-disclosure">
                      <summary>
                        {expired
                          ? "Clear expired invitation"
                          : "Revoke invitation"}
                        <span className="sr-only"> for {inv.email}</span>
                      </summary>
                      <p>
                        {expired
                          ? "Remove this expired link from the invitation list."
                          : `The invitation link for ${inv.email} will stop working.`}
                      </p>
                      <ActionForm
                        action={revokeInvite}
                        label={
                          expired ? "Clear invitation" : "Confirm revocation"
                        }
                        pendingLabel="Updating invitation…"
                        danger
                      >
                        <input
                          type="hidden"
                          name="organizationId"
                          value={org}
                        />
                        <input
                          type="hidden"
                          name="invitationId"
                          value={inv.id}
                        />
                      </ActionForm>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        ) : inviteRows ? (
          <p>No invitations. Create one when you’re ready to invite someone.</p>
        ) : (
          <div className="account-actions">
            <output>Invitation records are unavailable.</output>
            <RefreshAccountSection label="Refresh invitations" />
          </div>
        )}
      </AccountSection>
    </AccountPageFrame>
  );
}
