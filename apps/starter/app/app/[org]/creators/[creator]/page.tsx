import Link from "next/link";
import { notFound } from "next/navigation";
import { PostOriginals } from "@/components/post-source-media";
import { PlatformIcon } from "@/components/platform-icon";
import { ArrowUpRight } from "lucide-react";
import { SharedPostRow } from "@/components/shared-post-list";
import { WorkspaceSubpage } from "@/components/workspace-subpage";
import { backend, api } from "@/lib/backend";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { revalidatePath } from "next/cache";
import styles from "./creator.module.css";
import { creatorRouteKey } from "../../../../../../../packages/sources/creator-route";
import { ActionForm, type FormState } from "@/components/action-form";
import { platformPostKey } from "../../../../../../../packages/sources/post-identity";
import { creatorProfileUrl } from "../../../../../../../packages/social/creator-identity";

const postDate = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const platformLabels = { instagram: "Instagram", x: "X", tiktok: "TikTok" };

function displayDate(date: number | null) {
  return date === null ? undefined : postDate.format(date);
}

export default async function CreatorPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; creator: string }>;
  searchParams: Promise<{ after?: string; sharedAfter?: string }>;
}) {
  const { org, creator: segment } = await params;
  const creator = creatorRouteKey(segment) ?? notFound();
  const { after, sharedAfter } = await searchParams;
  const organizationId = org as Id<"organizations">;
  const base = `/app/${encodeURIComponent(org)}`;
  const href = `${base}/creators/${encodeURIComponent(creator)}`;
  const result = await (
    await backend()
  )
    .query(api.creators.read, {
      organizationId,
      creatorKey: creator,
      cursor: after,
      sharedCursor: sharedAfter,
    })
    .catch(() => null);
  const first = result?.items[0];
  const firstShared = result?.sharedItems[0];
  if (!result) notFound();
  const savedKeys = new Set<string>();
  const posts = result.items.filter((item) => {
    const keys = item.originals
      .map(platformPostKey)
      .filter((key) => key !== undefined);
    const duplicate = keys.some((key) => savedKeys.has(key));
    keys.forEach((key) => savedKeys.add(key));
    return !duplicate;
  });
  const sharedPosts = result.sharedItems.filter((item) => {
    return ![item.canonical, ...item.originals]
      .map(platformPostKey)
      .some((key) => key !== undefined && savedKeys.has(key));
  });
  const isSnapshot = await localSnapshotRequest();
  let profile: string | undefined;
  if (result.handle) {
    try {
      profile = creatorProfileUrl(creator, result.handle);
    } catch {
      /* Older records may not carry a public profile address. */
    }
  }
  const name = result.name.trim() || `@${result.handle}`;
  const profileHandle =
    result.handle &&
    name.replace(/^@/, "").toLowerCase() !== result.handle.toLowerCase()
      ? `@${result.handle}`
      : undefined;
  const monitoring = result.monitoring;
  const followMessage = isSnapshot
    ? "Following is unavailable in this read-only preview."
    : monitoring?.state === "unavailable"
      ? "The public feed is temporarily unavailable."
      : monitoring?.state === "ready"
        ? "Checking the public feed for new posts."
        : result.following && result.monitoringAvailable
          ? "New-post checks are starting."
          : result.monitoringAvailable
            ? "Follow to see new public posts here."
            : "New-post checks are unavailable for this profile.";

  const olderPosts = (
    saved: string | undefined,
    shared: string | undefined,
  ) => {
    const query = new URLSearchParams();
    if (saved) query.set("after", saved);
    if (shared) query.set("sharedAfter", shared);
    return `${href}?${query}`;
  };

  async function changeFollow(
    _state: FormState,
    form: FormData,
  ): Promise<FormState> {
    "use server";
    const following = form.get("following");
    if (following !== "yes" && following !== "no")
      return { error: "Choose Follow or Unfollow." };
    try {
      await (
        await backend()
      ).mutation(api.creators.setFollow, {
        organizationId,
        creatorKey: creator,
        following: following === "yes",
        sourceId: first?.id,
        familyId: first ? undefined : firstShared?.familyId,
      });
      revalidatePath(href);
      return {};
    } catch {
      return { error: "Following could not be updated. Try again." };
    }
  }

  async function changeSponsorship(
    _state: FormState,
    form: FormData,
  ): Promise<FormState> {
    "use server";
    const choice = form.get("sponsor");
    if (choice !== "yes" && choice !== "no")
      return { error: "Choose your contribution setting." };
    try {
      await (
        await backend()
      ).mutation(api.creators.setSponsorship, {
        organizationId,
        creatorKey: creator,
        sponsor: choice === "yes",
      });
      revalidatePath(href);
      return {};
    } catch {
      return { error: "Contributions could not be updated. Try again." };
    }
  }

  return (
    <WorkspaceSubpage org={org} title={name} backTo="posts">
      <div className={styles.identity}>
        <p className={styles.identityMeta}>
          {profileHandle && <span>{profileHandle}</span>}
          {profileHandle && <span aria-hidden="true">·</span>}
          <span className={styles.platformBadge}>
            <PlatformIcon kind={result.platform} size={15} />
            <span>{platformLabels[result.platform]}</span>
          </span>
        </p>
        {profile && (
          <a
            href={profile}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.external}
          >
            Open profile <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )}
      </div>
      <section className={styles.profile} aria-label="Creator following">
        <div>
          <strong>{result.following ? "Following" : "New posts"}</strong>
          <p>{followMessage}</p>
          {result.following && monitoring && (
            <p className={styles.schedule}>
              {monitoring.lastSuccessAt !== null && (
                <>
                  Last checked{" "}
                  <time
                    dateTime={new Date(monitoring.lastSuccessAt).toISOString()}
                  >
                    {displayDate(monitoring.lastSuccessAt)}
                  </time>
                  .{" "}
                </>
              )}
              Next check{" "}
              <time dateTime={new Date(monitoring.nextCheckAt).toISOString()}>
                {displayDate(monitoring.nextCheckAt)}
              </time>
            </p>
          )}
        </div>
        {!isSnapshot && (first || firstShared || result.following) && (
          <ActionForm
            action={changeFollow}
            label={result.following ? "Unfollow" : "Follow"}
            pendingLabel={result.following ? "Unfollowing…" : "Following…"}
          >
            <input
              type="hidden"
              name="following"
              value={result.following ? "no" : "yes"}
            />
          </ActionForm>
        )}
      </section>
      <section className={styles.section} aria-labelledby="creator-saved-title">
        <h2 id="creator-saved-title">Saved posts</h2>
        {posts.length > 0 ? (
          <ul className={styles.posts}>
            {posts.map((post) => (
              <SharedPostRow
                key={post.id}
                href={`${base}/posts/${post.id}`}
                title={post.title}
                detail={displayDate(post.publishedAt)}
                actions={<PostOriginals urls={post.originals} showLabels />}
              />
            ))}
          </ul>
        ) : (
          <p>
            {after
              ? "No saved posts on this page."
              : "This workspace has no saved posts from this creator."}
          </p>
        )}
        {result.next && (
          <Link
            className={styles.more}
            href={olderPosts(result.next, sharedAfter)}
            prefetch={false}
          >
            Older saved posts
          </Link>
        )}
      </section>
      {!!monitoring?.discoveries.length && (
        <section
          className={styles.section}
          aria-labelledby="creator-discovered-title"
        >
          <h2 id="creator-discovered-title">Newly found posts</h2>
          <ul className={styles.posts}>
            {monitoring.discoveries.map((post) => (
              <SharedPostRow
                key={post.url}
                href={`${base}?draft=${encodeURIComponent(post.url)}`}
                title="Review and save post"
                detail={displayDate(post.publishedAt)}
                actions={<PostOriginals urls={[post.url]} showLabels />}
              />
            ))}
          </ul>
        </section>
      )}
      {(sharedPosts.length > 0 || result.sharedNext) && (
        <section
          className={styles.section}
          aria-labelledby="creator-shared-title"
        >
          <h2 id="creator-shared-title">Shared analyses</h2>
          <ul className={styles.posts}>
            {sharedPosts.map((post) => (
              <SharedPostRow
                key={post.familyId}
                href={`${base}/catalog/${post.familyId}`}
                title={post.title}
                detail={displayDate(post.publishedAt)}
                actions={<PostOriginals urls={post.originals} showLabels />}
              />
            ))}
          </ul>
          {!sharedPosts.length && (
            <p>No additional shared analyses on this page.</p>
          )}
          {result.sharedNext && (
            <Link
              className={styles.more}
              href={olderPosts(after, result.sharedNext)}
              prefetch={false}
            >
              Older shared analyses
            </Link>
          )}
        </section>
      )}
      {result.pool && (
        <details className={styles.contributions}>
          <summary>
            {result.pool.enabled
              ? "Credit contributions on"
              : "Contribute credits for automatic analysis"}
          </summary>
          <p>
            You can contribute up to 10% of your included credits each billing
            period. VibeScroll shares eligible results and charges one follower
            for each successful analysis.
          </p>
          <p>
            {result.pool.used} of {result.pool.cap} credits used or reserved
            this period.
          </p>
          {result.pool.cap > 0 || result.pool.enabled ? (
            <ActionForm
              action={changeSponsorship}
              label={
                result.pool.enabled ? "Stop contributing" : "Contribute credits"
              }
              pendingLabel="Updating…"
            >
              <input
                type="hidden"
                name="sponsor"
                value={result.pool.enabled ? "no" : "yes"}
              />
            </ActionForm>
          ) : (
            <p>
              Automatic creator analysis requires eligible included credits.
            </p>
          )}
        </details>
      )}
    </WorkspaceSubpage>
  );
}
