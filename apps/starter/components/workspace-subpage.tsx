import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { AppTheme } from "./app-theme";
import { MotionPreference } from "./motion-preference";
import { NavigationIcon } from "./navigation-icon";
import { AnimatedNavigation } from "./animated-navigation";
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
    ["home", "Home", base, "home"],
    ["library", "Library", `${base}/posts`, "posts"],
    ["save", "Save", `${base}?capture=1`, "save"],
    ["work", "Work", `${base}/projects`, "projects"],
    ["account", "Account", `${base}/account`, "account"],
  ] as const;
  return (
    <div className={styles.frame}>
      <AppTheme />
      <MotionPreference />
      <aside className={styles.rail}>
        <Link className={styles.brand} href={base} prefetch={false} aria-label="VibeScroll Home">
          <Image src="/icon.svg" alt="" width={28} height={28} />
        </Link>
        <AnimatedNavigation className={styles.navigation} data-workspace-rail aria-label="Application">
          {destinations.map(([section, title, href, icon]) => (
            <Link key={section} href={href} prefetch={false}
              className={styles.destination}
              aria-label={title}
              aria-current={section === active ? "page" : undefined}>
              <NavigationIcon name={icon} />
              <span>{title}</span>
            </Link>
          ))}
        </AnimatedNavigation>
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
