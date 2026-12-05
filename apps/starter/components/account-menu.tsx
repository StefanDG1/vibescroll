"use client";
import * as Menu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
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
  mobile = false,
  active = false,
  profile,
  organizationId,
  workspace,
}: {
  go: (view: string) => void;
  demo?: boolean;
  mobile?: boolean;
  active?: boolean;
  profile?: AccountProfile;
  organizationId?: string;
  workspace?: string;
}) {
  if (mobile) {
    return (
      <button
        type="button"
        className={`account-trigger mobile-account-trigger ${active ? "active" : ""}`}
        aria-current={active ? "page" : undefined}
        onClick={() => go("menu")}
      >
        <ProfileAvatar
          key={profile?.pictureUrl ?? profile?.firstName ?? "default"}
          profile={profile ?? (demo ? { firstName: "Demo" } : undefined)}
        />
        <span>Account</span>
      </button>
    );
  }
  return (
    <Menu.Root>
      <Menu.Trigger
        className={`account-trigger ${active ? "active" : ""}`}
        aria-label="Account menu"
        aria-current={active ? "page" : undefined}
      >
        <ProfileAvatar
          key={profile?.pictureUrl ?? profile?.firstName ?? "default"}
          profile={profile ?? (demo ? { firstName: "Demo" } : undefined)}
        />
        <span>Account</span>
        <ChevronDown size={15} />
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
          <Menu.Item asChild className="menu-item">
            <Link href={demo ? "/app" : "/account"} prefetch={false}>
              <LogOut size={17} />
              {demo ? "Open your library" : "Account & sign out"}
            </Link>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
