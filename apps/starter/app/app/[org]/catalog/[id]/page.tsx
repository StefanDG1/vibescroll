import { backend, api } from "@/lib/backend";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { FileQuestion } from "lucide-react";
import { WorkspaceSubpage } from "@/components/workspace-subpage";
import { PostInsightReader } from "@/components/post-insight-reader";
import { SharedInsightList } from "@/components/shared-post-list";
import { neutralCloudAnalysis } from "../../../../../../../packages/contracts/cloud-catalog";
import Link from "next/link";
import {
  OriginalCaption,
  PostMediaCarousel,
  PostOriginals,
} from "@/components/post-source-media";
import type { PostSlide } from "@/lib/home-feed";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
}: {
  params: Promise<{ org: string; id: string }>;
}) {
  const { org, id } = await params;
  const post = (await localSnapshotRequest())
    ? null
    : await (
        await backend()
      )
        .mutation(api.catalogBrowse.detail, {
          organizationId: org as Id<"organizations">,
          familyId: id as Id<"catalogFamilies">,
        })
        .catch(() => null);
  if (!post)
    return (
      <WorkspaceSubpage org={org} title="Post unavailable" backTo="catalog">
        <section className="shared-empty">
          <FileQuestion size={23} strokeWidth={1.65} aria-hidden="true" />
          <p>
            This post may have been removed or your access may have changed.
          </p>
        </section>
      </WorkspaceSubpage>
    );
  const analysis = neutralCloudAnalysis.parse(post.analysis);
  const media = new Map<number, PostSlide>();
  const photoNumbers = new Map<string, number>();
  for (const [index, frame] of post.frames.entries()) {
    const assetIndex = frame.assetIndex ?? index;
    if (frame.mediaKind === "image" && frame.assetIndex != null)
      photoNumbers.set(frame.id, frame.assetIndex + 1);
    if (!media.has(assetIndex))
      media.set(assetIndex, {
        id: frame.reference,
        index: assetIndex,
        kind: frame.mediaKind,
        portrait: frame.height > frame.width,
      });
  }
  return (
    <WorkspaceSubpage org={org} title={post.title} backTo="catalog">
      <PostInsightReader sourceAction={null} sourcePreview={<>
      <div className="catalog-post-meta">
        {post.creator ? (
          <Link
            href={`/app/${org}/creators/${encodeURIComponent(post.creator.key)}`}
            prefetch={false}
          >
            {post.authorName || `@${post.creator.handle}`}
          </Link>
        ) : (
          post.authorName && <span>{post.authorName}</span>
        )}
        <PostOriginals urls={post.originals.length ? post.originals : [post.canonical]} />
      </div>
      <PostMediaCarousel
        slides={[...media.values()]}
        original={post.canonical}
      />
      <OriginalCaption caption={post.caption} />
      <p className="catalog-post-summary">{analysis.summary}</p>
      {analysis.warnings.length > 0 && (
        <ul className="catalog-warnings">
          {analysis.warnings.map((warning, index) => (
            <li key={index}>{warning}</li>
          ))}
        </ul>
      )}
      </>}>
        <SharedInsightList insights={analysis.insights.map((insight) => ({
          ...insight,
          evidence: [...new Set(insight.evidence.map((ref) => {
            if (ref.kind === "image_observation") {
              const number = photoNumbers.get(ref.id);
              return number === undefined ? "Cited photo" : `Photo ${number}`;
            }
            if (ref.startMs === null) return "Cited excerpt";
            return `${Math.floor(ref.startMs / 60_000)}:${String(Math.floor(ref.startMs / 1000) % 60).padStart(2, "0")}`;
          }))],
        }))} />
      </PostInsightReader>
    </WorkspaceSubpage>
  );
}
