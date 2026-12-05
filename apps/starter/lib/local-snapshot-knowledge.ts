import { createHash } from "node:crypto";
import { categoryKey } from "../../../packages/categories";
import {
  cloudCitationForDisplay,
  sourceEvidenceFrames,
} from "../../../packages/media/cloud-frames";

type SnapshotCategory = {
  key: string;
  name: string;
  level: string;
  parents?: string[];
};

type Citation = {
  id: string;
  kind: string;
  startMs?: number | null;
  endMs?: number | null;
  assetIndex?: number;
};

type Insight = {
  id: string;
  title?: string;
  claim: string;
  icon?: string;
  categories?: string[];
  topics?: string[];
  evidence?: Citation[];
};

type CapturedSource = {
  title?: string;
  state?: string;
  rightsAttested?: boolean;
  generation?: number;
  updatedAt?: number;
  categoryKeys?: string[];
  tags?: string[];
  analysis?: { insights?: Insight[] };
  linkPreview?: { authorName?: string };
};

type SnapshotKnowledgeData = {
  capturedAt: string;
  categories: SnapshotCategory[];
  library: { _id?: string; categoryKeys?: string[]; tags?: string[] }[];
  posts: { id?: string; title?: string; authorName?: string }[];
  sources: Record<string, CapturedSource>;
};

const coverage =
  "This preview uses the captured post categories and insight tags.";

function normalizedKey(value: string) {
  try {
    return categoryKey(value);
  } catch {
    return undefined;
  }
}

function categoryLookup(categories: SnapshotCategory[]) {
  const keys = new Map(categories.map(({ key, level }) => [key, level]));
  const names = new Map<string, Set<string>>();
  for (const { key, name } of categories) {
    const normalized = normalizedKey(name);
    if (normalized) {
      const matching = names.get(normalized) ?? new Set<string>();
      matching.add(key);
      names.set(normalized, matching);
    }
  }
  return (value: string) => {
    const key = normalizedKey(value);
    if (!key) return undefined;
    if (keys.has(key)) return key;
    const named = names.get(key);
    return named?.size === 1 ? named.values().next().value : undefined;
  };
}

export function localCategoryMembership(
  data: Pick<SnapshotKnowledgeData, "categories" | "library" | "sources">,
) {
  const resolveCategory = categoryLookup(data.categories);
  const summaries = new Map(data.library.map((post) => [post._id, post]));
  return (sourceId: string) => {
    const source = Object.hasOwn(data.sources, sourceId)
      ? data.sources[sourceId]
      : undefined;
    const summary = summaries.get(sourceId);
    const direct = source?.categoryKeys ?? summary?.categoryKeys;
    if (direct) return new Set(direct);
    return new Set(
      (source?.tags ?? summary?.tags ?? []).flatMap((tag) => {
        const key = resolveCategory(tag);
        return key ? [key] : [];
      }),
    );
  };
}

function snapshotKnowledgeIndex(data: SnapshotKnowledgeData) {
  const categories = data.categories.filter(({ key, name, level }) =>
    Boolean(key && name && (level === "collection" || level === "topic")),
  );
  const collections = categories.filter(({ level }) => level === "collection");
  const topicKeys = new Set(
    categories.filter(({ level }) => level === "topic").map(({ key }) => key),
  );
  const resolveCategory = categoryLookup(categories);
  const categoryMembership = localCategoryMembership(data);
  const postCounts = new Map<string, number>();
  const members = new Map<string, { sourceId: string; insight: Insight }[]>();
  for (const [sourceId, source] of Object.entries(data.sources)) {
    if (!source.rightsAttested || source.state === "deleted") continue;
    const assigned = categoryMembership(sourceId);
    for (const key of assigned)
      postCounts.set(key, (postCounts.get(key) ?? 0) + 1);
    if (
      source.state !== "ready" ||
      source.generation === undefined ||
      source.updatedAt === undefined
    )
      continue;

    for (const insight of source.analysis?.insights ?? []) {
      if (!insight.id || !insight.claim?.trim()) continue;
      const matched = new Set<string>();
      for (const tag of [
        ...(insight.topics ?? []),
        ...(insight.categories ?? []),
      ]) {
        const key = resolveCategory(tag);
        if (key && topicKeys.has(key) && assigned.has(key)) matched.add(key);
      }
      for (const key of matched) {
        const entries = members.get(key) ?? [];
        entries.push({ sourceId, insight });
        members.set(key, entries);
      }
    }
  }

  const topics = categories.map((category) => {
    const parents = collections.filter(({ name }) =>
      category.parents?.includes(name),
    );
    return {
      id: category.key,
      categoryKey: category.key,
      name: category.name,
      ...(parents.length === 1 ? { parentId: parents[0].key } : {}),
      ...(category.level === "collection" ? { collection: true as const } : {}),
      ideas: members.get(category.key)?.length ?? 0,
      posts: postCounts.get(category.key) ?? 0,
    };
  });
  return { topics, members };
}

export function localKnowledgeTopics(
  data: SnapshotKnowledgeData,
  search: unknown,
) {
  const { topics } = snapshotKnowledgeIndex(data);
  const query =
    typeof search === "string" ? search.trim().slice(0, 120).toLowerCase() : "";
  const found = query
    ? new Set(
        topics
          .filter(({ name }) => name.toLowerCase().includes(query))
          .map(({ id }) => id),
      )
    : undefined;
  const parents =
    found &&
    new Set(
      topics.flatMap(({ id, parentId }) =>
        parentId && found.has(id) ? [parentId] : [],
      ),
    );
  return {
    items: found
      ? topics.filter(
          ({ id, parentId }) =>
            found.has(id) ||
            parents?.has(id) ||
            (parentId && found.has(parentId)),
        )
      : topics,
    next: null,
    scope: "workspace",
    scopes: ["workspace"],
    mode: "snapshot" as const,
    suggestedTopicId: topics.find(({ ideas }) => ideas > 0)?.id,
    coverage,
  };
}

export function localEvidenceFilename(reference: string) {
  return createHash("sha256").update(reference).digest("hex") + ".jpg";
}

export function localKnowledgeDetail(
  data: SnapshotKnowledgeData,
  args: { topicId?: unknown; cursor?: unknown },
  evidenceFiles: ReadonlySet<string>,
) {
  const { topics, members } = snapshotKnowledgeIndex(data);
  const topic = topics.find(({ id }) => id === args.topicId);
  if (!topic || topic.collection)
    throw new Error("Topic unavailable in this snapshot.");
  const offset = args.cursor === undefined ? 0 : Number(args.cursor);
  if (!Number.isSafeInteger(offset) || offset < 0)
    throw new Error("Invalid cursor.");
  const pageSize = 20;
  const entries = members.get(topic.id) ?? [];
  const time = Date.parse(data.capturedAt);
  return {
    topic: { name: topic.name },
    members: entries
      .slice(offset, offset + pageSize)
      .map(({ sourceId, insight }) => {
        const source = data.sources[sourceId];
        const post = data.posts.find(({ id }) => id === sourceId);
        const frames = sourceEvidenceFrames(source, time);
        const citedFrame = (insight.evidence ?? [])
          .map((reference) => ({
            reference,
            display: cloudCitationForDisplay(source, reference, time),
          }))
          .filter(({ display }) => display.kind === "frame")
          .map(({ reference, display }) => ({
            reference,
            frame: frames.find(
              (entry: { id: string }) => entry.id === display.id,
            ),
          }))
          .find(
            ({ frame }) =>
              frame && evidenceFiles.has(localEvidenceFilename(frame.id)),
          );
        const frame = citedFrame?.frame;
        const photoIndex =
          frame?.mediaKind === "image"
            ? frame.sourceAssetIndex
            : citedFrame?.reference.assetIndex;
        const photo =
          frame?.mediaKind === "image" ||
          citedFrame?.reference.kind === "image_observation";
        const reference = {
          sourceId,
          generation: source.generation,
          revision: source.updatedAt,
          insightId: insight.id,
        };
        return {
          _id: JSON.stringify([
            reference.sourceId,
            reference.generation,
            reference.revision,
            reference.insightId,
          ]),
          evidence: {
            title: source.title ?? post?.title,
            reference,
            insight,
            preview: {
              authorName: source.linkPreview?.authorName ?? post?.authorName,
              ...(frame
                ? {
                    frame: {
                      id: frame.id,
                      ...(photo && Number.isSafeInteger(photoIndex)
                        ? { photoNumber: photoIndex + 1 }
                        : !photo && Number.isFinite(frame.startMs)
                          ? { timeMs: frame.startMs }
                          : {}),
                    },
                  }
                : {}),
            },
          },
        };
      }),
    summaries: [],
    next: offset + pageSize < entries.length ? String(offset + pageSize) : null,
    coverage,
  };
}
