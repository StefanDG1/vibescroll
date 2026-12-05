"use client";

import Link from "next/link";
import { Cookie, Database, ShieldCheck, UserRound } from "lucide-react";
import { AccountSection } from "./account-layout";
import { CloudCatalogReceipts } from "./cloud-catalog-controls";
import { CookieSettings } from "./consent";

export function AccountPrivacy({
  org,
  role,
  preview,
  demo,
  disabled,
  call,
}: {
  org: string;
  role?: string;
  preview: boolean;
  demo: boolean;
  disabled: boolean;
  call: (operation: string, args: unknown) => Promise<unknown>;
}) {
  return (
    <div className="account-content">
      <AccountSection
        title="Workspace content"
        icon={Database}
        description="Export saved posts, analysis and project records. Original media follows the workspace retention policy."
      >
        {!preview && !demo && role === "owner" && (
          <div className="account-actions">
            <a className="button secondary" href={`/app/${org}/content-export`}>
              Download content export
            </a>
            <Link prefetch={false} href={`/app/${org}/settings`}>
              Workspace settings
            </Link>
          </div>
        )}
        {preview && (
          <p className="muted">
            Workspace exports are unavailable in this view.
          </p>
        )}
        {!preview && !demo && role !== "owner" && (
          <p className="muted">A workspace owner can download this export.</p>
        )}
      </AccountSection>
      <AccountSection
        title="Sharing and contributions"
        icon={ShieldCheck}
        description="Review access you granted to saved posts and contributions you shared with the catalog."
      >
        <Link prefetch={false} href={`/app/${org}/shared`}>
          Review shared posts
        </Link>
        {!preview && !demo && (
          <CloudCatalogReceipts
            key={org}
            organizationId={org}
            disabled={disabled}
            call={call}
          />
        )}
      </AccountSection>
      <div className="account-grid account-grid-start">
        <AccountSection
          title="Account data"
          icon={UserRound}
          description="Export personal account records or request account deletion from your profile."
        >
          <Link prefetch={false} href={`/account?workspace=${org}`}>
            Manage account data
          </Link>
        </AccountSection>
        <AccountSection title="Cookie preferences" icon={Cookie}>
          <div className="account-actions">
            <CookieSettings className="secondary" />
            <Link
              prefetch={false}
              href={`/app/${org}/account#notification-preferences`}
            >
              Notification preferences
            </Link>
          </div>
        </AccountSection>
      </div>
    </div>
  );
}
