"use client";
import * as Menu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import Image from "next/image";
import { useState, useTransition } from "react";
import { clearAnalyticsJourney } from "@/lib/analytics";
import { clearLibraryPlaces } from "@/lib/library-place";
export type AccountProfile = {
  firstName?: string | null;
  name?: string;
  pictureUrl?: string | null;
};
export function ProfileAvatar({ profile }: { profile?: AccountProfile }) {
  const [failed, setFailed] = useState(false);
  const name = profile?.firstName || profile?.name || "User";
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() || "U";
  const picture = profile?.pictureUrl?.startsWith("https://")
    ? profile.pictureUrl
    : null;
  return (
    <span className="account-avatar" aria-hidden="true">
      {picture && !failed ? (
        <Image
          src={picture}
          alt=""
          width={28}
          height={28}
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        initial
      )}
    </span>
  );
}
import {
  UserRound,
  ArrowLeftRight,
  LogOut,
  ChevronDown,
  CircleHelp,
} from "lucide-react";
export function AccountMenu({
  go,
  demo = false,
  localSnapshot = false,
  signOutAction,
  mobile = false,
  active = false,
  profile,
  organizationId,
  workspace,
}: {
  go: (view: string) => void;
  demo?: boolean;
  localSnapshot?: boolean;
  signOutAction?: () => Promise<void>;
  mobile?: boolean;
  active?: boolean;
  profile?: AccountProfile;
  organizationId?: string;
  workspace?: string;
}) {
  const [signingOut, startSignOut] = useTransition();
  if (mobile) {
    return (
      <button
        type="button"
        className={`account-trigger mobile-account-trigger ${active ? "active" : ""}`}
        aria-label="Account"
        aria-current={active ? "page" : undefined}
        onClick={() => go("menu")}
      >
        <ProfileAvatar
          key={profile?.pictureUrl ?? profile?.firstName ?? "default"}
          profile={profile ?? (demo ? { firstName: "Demo" } : undefined)}
        />
      </button>
    );
  }
  return (
    <Menu.Root>
      <Menu.Trigger
        className={`account-trigger ${active ? "active" : ""}`}
        aria-current={active ? "page" : undefined}
      >
        <ProfileAvatar
          key={profile?.pictureUrl ?? profile?.firstName ?? "default"}
          profile={profile ?? (demo ? { firstName: "Demo" } : undefined)}
        />
        <span>Account</span>
        <ChevronDown size={15} aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className="account-menu"
          side="top"
          sideOffset={8}
          align="end"
          collisionPadding={12}
        >
          <Menu.Label className="account-identity">
            <ProfileAvatar profile={profile ?? (demo ? { firstName: "Demo" } : undefined)} />
            <span className="account-identity-labels">
              <strong>{profile?.name || profile?.firstName || (demo ? "Demo account" : "Your account")}</strong>
              {workspace && <small>{workspace}</small>}
            </span>
          </Menu.Label>
          <Menu.Item className="menu-item" onSelect={() => go("menu")}>
            <UserRound size={17} />
            Account settings
          </Menu.Item>
          {!demo && organizationId && (
            <Menu.Item asChild className="menu-item">
              <Link href={`/app/workspaces?from=${encodeURIComponent(organizationId)}`} prefetch={false}>
                <ArrowLeftRight size={17} /> Switch workspace
              </Link>
            </Menu.Item>
          )}
          <Menu.Separator className="menu-separator" />
          <Menu.Sub>
            <Menu.SubTrigger className="menu-item">
              <CircleHelp size={17} /> About VibeScroll
            </Menu.SubTrigger>
            <Menu.Portal>
              <Menu.SubContent className="account-menu" sideOffset={7} collisionPadding={12}>
                <Menu.Label className="version-label" title={process.env.NEXT_PUBLIC_APP_COMMIT}>
                  Alpha · {process.env.NEXT_PUBLIC_APP_VERSION ?? "Local preview"}
                </Menu.Label>
                <Menu.Item asChild className="menu-item"><Link href="/help">Help center</Link></Menu.Item>
                <Menu.Item asChild className="menu-item"><Link href="/">Website</Link></Menu.Item>
              </Menu.SubContent>
            </Menu.Portal>
          </Menu.Sub>
          {demo ? (
            <Menu.Item asChild className="menu-item">
              <Link href="/app" prefetch={false}>
                <LogOut size={17} />
                Open your library
              </Link>
            </Menu.Item>
          ) : !localSnapshot && signOutAction ? (
            <Menu.Item
              className="menu-item"
              disabled={signingOut}
              onSelect={() => {
                clearAnalyticsJourney();
                try {
                  clearLibraryPlaces(localStorage);
                } catch {
                  /* Signing out does not depend on storage. */
                }
                startSignOut(() => {
                  void signOutAction();
                });
              }}
            >
              <LogOut size={17} />
              {signingOut ? "Signing out…" : "Sign out"}
            </Menu.Item>
          ) : !localSnapshot ? (
            <Menu.Item asChild className="menu-item">
              <Link href="/account" prefetch={false}>
                <LogOut size={17} />
                Sign out
              </Link>
            </Menu.Item>
          ) : null}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
