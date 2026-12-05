import { backend, api } from "@/lib/backend";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import Link from "next/link";
import { SharedPostRow } from "@/components/shared-post-list";
import { WorkspaceSubpage } from "@/components/workspace-subpage";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { org } = await params;
  const scope = { organizationId: org as Id<"organizations"> };
  const cursor = (await searchParams).cursor;
  const page = await (async () => {
    if (await localSnapshotRequest()) return null;
    const client = await backend();
    const status = await client.query(api.catalogAccess.status, scope);
    return status.enabled && status.available
      ? client.query(api.catalogBrowse.list, { ...scope, cursor })
      : null;
  })();
  return (
    <WorkspaceSubpage org={org} title="Shared catalog" backTo="posts">
      {!page ? (
        <section className="shared-empty">
          <h2>Catalog access is unavailable</h2>
          <p>Check catalog access in workspace settings.</p>
          <Link className="button secondary" href={`/app/${org}/settings`} prefetch={false}>
            Open settings
          </Link>
        </section>
      ) : (
        <>
          <p className="muted">Shared catalog posts available to this workspace.</p>
          <ul className="m-0 list-none p-0" aria-label="Catalog posts">
            {page.items.map((post) => (
              <SharedPostRow
                key={post.familyId}
                href={`/app/${org}/catalog/${post.familyId}`}
                title={post.title}
                byline={post.authorName}
                detail={`${post.insightCount} ${post.insightCount === 1 ? "insight" : "insights"}${post.durationSeconds === null ? "" : ` · ${Math.round(post.durationSeconds)} sec`}`}
                thumbnail={post.thumbnailReference}
              />
            ))}
          </ul>
          {!page.items.length && <p className="muted">No readable posts on this page.</p>}
          {page.next && (
            <Link className="button secondary" href={`/app/${org}/catalog?cursor=${encodeURIComponent(page.next)}`} prefetch={false}>
              Next page
            </Link>
          )}
        </>
      )}
    </WorkspaceSubpage>
  );
}
