"use client";

import Link from "next/link";
import { Cookie, Database, UserRound } from "lucide-react";
import { AccountSection } from "./account-layout";
import { CookieSettings } from "./consent";

export function AccountPrivacy({
  org,
  role,
  preview,
  demo,
}: {
  org: string;
  role?: string;
  preview: boolean;
  demo: boolean;
  disabled?: boolean;
  call?: (operation: string, args: unknown) => Promise<unknown>;
}) {
  return (
    <div className="account-content">
      <AccountSection
        title="Workspace content"
        icon={Database}
        description="Export saved posts, analysis and project records."
      >
        {!preview && !demo && role === "owner" && (
          <div className="account-actions">
            <a className="button secondary" href={`/app/${org}/content-export`}>
              Download content export
            </a>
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
      <div className="account-grid account-grid-start">
        <AccountSection
          title="Account data"
          icon={UserRound}
          description="Export personal account records or request account deletion."
        >
          <Link prefetch={false} href={`/account?workspace=${org}`}>
            Manage account data
          </Link>
        </AccountSection>
        <AccountSection title="Cookie preferences" icon={Cookie}>
          <div className="account-actions">
            <CookieSettings className="secondary" />
          </div>
        </AccountSection>
      </div>
    </div>
  );
}
