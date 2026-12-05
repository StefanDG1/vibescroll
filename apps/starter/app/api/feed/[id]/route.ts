import { localSnapshotEnabled } from "@/lib/local-snapshot-mode";
import { backend, api } from "@/lib/backend";
import { sourceUnavailable, workspaceAccessLost } from "@/lib/workspace-access";
import { unstable_rethrow } from "next/navigation";
import { toFeedDetail } from "@/lib/feed-detail";
import type { Id } from "../../../../../../convex/_generated/dataModel";

const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};

/** A normal-session, read-only projection. No model, source acquisition or credit write. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const organizationId = new URL(request.url).searchParams.get(
      "organizationId",
    );
    if (!organizationId)
      return Response.json(
        { error: "Post unavailable." },
        { status: 404, headers },
      );
    const client = await backend();
    const id = (await params).id as Id<"sources">;
    const [source, projects, recommendations] = await Promise.all([
      client.query(api.product.detail, {
        id,
        organizationId: organizationId as Id<"organizations">,
      }),
      client.query(api.product.repositories, {
        organizationId: organizationId as Id<"organizations">,
      }),
      client
        .query(api.projectRecommendations.read, {
          organizationId: organizationId as Id<"organizations">,
          sourceId: id,
        })
        .catch(() => null),
    ]);
    if (!source || source.state !== "ready")
      return Response.json(
        { error: "Post unavailable." },
        { status: 404, headers },
      );
    const detail = toFeedDetail(source, projects, recommendations);
    if (localSnapshotEnabled(request.headers.get("host"))) {
      const { localFeedEngagement } = await import("@/lib/local-snapshot");
      detail.engagement = localFeedEngagement(id);
    }
    return Response.json(detail, { headers });
  } catch (error) {
    unstable_rethrow(error);
    return Response.json(
      { error: "Post unavailable." },
      {
        status: workspaceAccessLost(error)
          ? 403
          : sourceUnavailable(error)
            ? 404
            : 503,
        headers,
      },
    );
  }
}
