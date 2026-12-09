import {
  ArrowLeftRight,
  CircleHelp,
  Cog,
  CreditCard,
  Download,
  Gauge,
  Plug,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { AccountLink, AccountSection, AccountStatus } from "./account-layout";
import { AppTheme } from "./app-theme";
import { CookieSettings } from "./consent";
import { MotionPreference } from "./motion-preference";
import { SignOutButton } from "./sign-out-button";
import { clipboardSaveEnabled, setClipboardSaveEnabled } from "../lib/clipboard-capture";

export function AccountOverview({
  avatar,
  name,
  workspace,
  organizationId,
  role,
  privateLibrary,
  demo,
  localSnapshot = false,
  signOutAction,
  go,
  notificationSettings,
  viewerId,
}: {
  avatar: ReactNode;
  name: string;
  workspace: string;
  organizationId: string;
  role?: string | null;
  privateLibrary?: boolean;
  demo?: boolean;
  localSnapshot?: boolean;
  signOutAction?: () => Promise<void>;
  go: (view: string) => void;
  notificationSettings?: ReactNode;
  viewerId?: string;
}) {
  const base = `/app/${organizationId}`;
  const isTeam = !privateLibrary;
  return (
    <div className="account-content account-overview">
      <section className="account-identity">
        <div className="account-identity-main">
          {avatar}
          <div>
            <h2>{name}</h2>
            <p>{workspace}</p>
          </div>
        </div>
        <div className="account-identity-actions">
          {privateLibrary && <AccountStatus>Private library</AccountStatus>}
          {!demo && !localSnapshot && signOutAction && (
            <form action={signOutAction}>
              <SignOutButton />
            </form>
          )}
        </div>
      </section>
      <div className="account-grid">
        {!demo && (
          <AccountSection title="Workspace">
            <div className="account-link-list">
              <AccountLink
                title="Switch workspace"
                icon={ArrowLeftRight}
                href={`/app/workspaces?from=${organizationId}`}
              />
              <AccountLink
                title="Workspace settings"
                description="Name and workspace controls"
                icon={Cog}
                href={`${base}/settings`}
              />
              {isTeam && (
                <AccountLink title="Team" icon={Users} href={`${base}/team`} />
              )}
              {isTeam && (role === "owner" || role === "admin") && (
                <AccountLink
                  title="Audit log"
                  description="Recent workspace changes"
                  icon={ShieldCheck}
                  href={`${base}/audit`}
                />
              )}
            </div>
          </AccountSection>
        )}
        <AccountSection title="Connections and billing">
          <div className="account-link-list">
            <AccountLink
              title="Connections"
              description="AI processing, assistants and GitHub"
              icon={Plug}
              onClick={() => go("connections")}
            />
            <AccountLink
              title="Usage"
              description="Credit balance and activity"
              icon={Gauge}
              onClick={() => go("usage")}
            />
            <AccountLink
              title="Billing"
              description="Subscription and payments"
              icon={CreditCard}
              onClick={() => go("billing")}
            />
          </div>
        </AccountSection>
        <AccountSection title="Preferences">
          <div className="account-preferences">
            <AppTheme control />
            <MotionPreference control />
            {viewerId && !demo && <CapturePreference key={viewerId} viewerId={viewerId} />}
            <div id="notification-preferences">{notificationSettings}</div>
            <CookieSettings className="secondary" />
          </div>
        </AccountSection>
        <AccountSection title="Data and support">
          <div className="account-link-list">
            {!demo && !localSnapshot && (
              <AccountLink
                title="Account & data"
                description="Exports, invoices and account deletion"
                icon={UserRound}
                href={`/account?workspace=${organizationId}`}
              />
            )}
            {!demo && !localSnapshot && role === "owner" && (
              <a
                className="account-link"
                href={`${base}/content-export`}
              >
                <span className="account-icon" aria-hidden="true">
                  <Download size={18} strokeWidth={1.7} />
                </span>
                <span className="account-link-copy">
                  <strong>Download workspace content</strong>
                  <span>Export saved posts, analysis and projects</span>
                </span>
              </a>
            )}
            <AccountLink
              title="Help center"
              description="Guides and troubleshooting"
              icon={CircleHelp}
              href="/help"
            />
          </div>
        </AccountSection>
      </div>
    </div>
  );
}

function CapturePreference({ viewerId }: { viewerId: string }) {
  const [enabled, setEnabled] = useState(() => clipboardSaveEnabled(viewerId));
  return (
    <label className="motion-preference">
      <input type="checkbox" checked={enabled} onChange={(event) => {
        setEnabled(event.target.checked);
        setClipboardSaveEnabled(viewerId, event.target.checked);
      }} />
      Save clipboard links automatically
    </label>
  );
}
