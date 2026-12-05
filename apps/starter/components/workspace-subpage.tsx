import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CircleUserRound, FolderGit2, House, Library, Plus } from "lucide-react";
import { AppTheme } from "./app-theme";
import type { ReactNode } from "react";
import styles from "./workspace-subpage.module.css";

type FrameSection = "home" | "library" | "work" | "account";

export function WorkspaceFrame({
  org,
  active,
  children,
}: {
  org: string;
  active: FrameSection;
  children: ReactNode;
}) {
  const base = `/app/${encodeURIComponent(org)}`;
  const destinations = [
    ["home", "Home", base, House],
    ["library", "Library", `${base}/posts`, Library],
    ["save", "Save", `${base}?capture=1`, Plus],
    ["work", "Work", `${base}/projects`, FolderGit2],
    ["account", "Account", `${base}/account`, CircleUserRound],
  ] as const;
  return (
    <div className={styles.frame}>
      <AppTheme />
      <aside className={styles.rail}>
        <Link className={styles.brand} href={base} prefetch={false} aria-label="VibeScroll Home">
          <Image src="/icon.svg" alt="" width={28} height={28} />
        </Link>
        <nav className={styles.navigation} aria-label="Application">
          {destinations.map(([section, title, href, Icon]) => (
            <Link key={section} href={href} prefetch={false}
              className={styles.destination}
              aria-current={section === active ? "page" : undefined}>
              <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
              {title}
            </Link>
          ))}
        </nav>
      </aside>
      <div className={styles.body}>{children}</div>
    </div>
  );
}

export function WorkspaceSubpage({
  org,
  title,
  backTo = "account",
  children,
}: {
  org: string;
  title: string;
  backTo?: "account" | "projects" | "billing" | "posts" | "catalog";
  children: ReactNode;
}) {
  const backLabel = {
    account: "Account",
    projects: "Projects",
    billing: "Billing",
    posts: "Posts",
    catalog: "Shared catalog",
  }[backTo];
  return (
    <WorkspaceFrame org={org}
      active={backTo === "projects" ? "work" :
        backTo === "posts" || backTo === "catalog" ? "library" : "account"}>
      <div className="workspace-subpage">
      <main id="main" className="workspace-subpage-content">
        <Link className="workspace-subpage-back" href={`/app/${org}/${backTo}`}>
          <ArrowLeft size={17} aria-hidden="true" /> {backLabel}
        </Link>
        <h1>{title}</h1>
        {children}
      </main>
      </div>
    </WorkspaceFrame>
  );
}
