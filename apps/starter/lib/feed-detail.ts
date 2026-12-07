import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import { postDisplayTitle } from "../../../packages/sources/display";
import { postThumbnailCandidates } from "../../../packages/sources/thumbnail";
import { postResources } from "../../../packages/sources/post-resources";
import {
  feedInsightEvidence,
  orderedFeedMedia,
  type FeedDetail,
} from "./home-feed";
import {
  postTopics,
  suggestProjects,
  type ProjectSuggestions,
} from "./project-suggestions";

type SourceDetail = NonNullable<FunctionReturnType<typeof api.product.detail>>;
type FeedProject = Pick<
  FunctionReturnType<typeof api.product.repositories>[number],
  "_id" | "fullName" | "enabled" | "confirmed" | "status" | "profile"
>;

/** Project an authorized source into the shared Home and full-post card. */
export function toFeedDetail(
  source: SourceDetail,
  projects: FeedProject[],
  recommendations?: ProjectSuggestions | null,
  now = Date.now(),
): FeedDetail {
  const caption = source.preparedService?.post?.text ?? source.orderedMedia?.post?.caption ??
    (source.kind === "text" ? source.originalText ?? source.text : undefined) ??
    source.acquisition?.description;
  const resources = postResources({
    caption: caption ?? source.originalText ?? source.text,
    evidence: source.preparedService?.observations ?? source.sharedCloud?.observations ?? source.orderedMedia?.evidence,
    insights: source.analysis?.insights ?? [],
    resources: source.analysis?.resources,
    originalUrls: source.originalLinks ?? [source.url ?? source.canonical],
  });
  return {
    id: source._id,
    generation: source.generation,
    title: postDisplayTitle(source),
    authorName: source.linkPreview?.authorName ?? null,
    ...(source.creator && source.creator.generation === source.generation
      ? { creatorKey: source.creator.key }
      : {}),
    caption,
    slides: orderedFeedMedia(source),
    url: source.url ?? null,
    originalLinks: source.originalLinks,
    summary: source.summary ?? "",
    durationMs:
      source.linkPreview?.durationSeconds == null
        ? null
        : Math.round(source.linkPreview.durationSeconds * 1000),
    categoryKeys: postTopics(source),
    thumbnailAssetIds: postThumbnailCandidates(source),
    analysisVersionId: source.analysisVersion?.id ?? null,
    resources,
    insights: (source.analysis?.insights ?? []).map((insight: any) => ({
      id: insight.id,
      title: insight.title,
      claim: insight.claim,
      icon: insight.icon,
      categories: insight.categories,
      ...feedInsightEvidence(source, insight.evidence, now),
    })),
    proposals: [...(source.proposals ?? [])]
      .sort(
        (a: any, b: any) =>
          (b.updatedAt ?? 0) - (a.updatedAt ?? 0) ||
          String(a._id).localeCompare(String(b._id)),
      )
      .slice(0, 20)
      .map((proposal: any) => ({
        id: proposal._id,
        title: proposal.title,
        projectId: proposal.repositoryId,
        projectName:
          projects.find((project) => project._id === proposal.repositoryId)
            ?.fullName ?? "Project",
        version: proposal.version,
        insightIds:
          proposal.detail?.insightIds ??
          proposal.references
            ?.map((reference: any) => reference.insightId)
            .filter(Boolean) ??
          [],
        review: proposal.review,
        disposition: proposal.disposition,
        currentProblem: proposal.detail?.currentProblem,
        steps: proposal.detail?.steps,
        proposedChange: proposal.detail?.proposedChange,
        acceptanceCriteria: proposal.detail?.acceptanceCriteria ?? [],
      })),
    suggestions:
      recommendations?.versionId === (source.analysisVersion?.id ?? null)
        ? recommendations
        : suggestProjects(source, projects),
    allProjects: projects.map((project) => ({
      id: project._id,
      name: project.fullName,
    })),
    projects: projects
      .filter(
        (project) =>
          project.enabled &&
          project.confirmed &&
          project.status === "connected",
      )
      .map((project) => ({ id: project._id, name: project.fullName })),
  };
}
