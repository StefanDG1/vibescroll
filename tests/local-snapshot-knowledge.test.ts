// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  localCategoryMembership,
  localEvidenceFilename,
  localKnowledgeDetail,
  localKnowledgeTopics,
} from "../apps/starter/lib/local-snapshot-knowledge";

const cited = {
  id: "original-insight-id",
  title: "Use a preview",
  claim: "Show a useful example before setup.",
  categories: ["Product design"],
  topics: ["product_design"],
  evidence: [{ id: "exact-frame", kind: "frame", startMs: 1200 }],
};

const snapshot = {
  capturedAt: "2026-11-25T10:00:00Z",
  categories: [
    { key: "domain_design", name: "Design work", level: "collection" },
    {
      key: "product_design",
      name: "Product design",
      level: "topic",
      parents: ["Design work"],
    },
    {
      key: "research",
      name: "User research",
      level: "topic",
      parents: ["Design work"],
    },
  ],
  posts: [{ id: "source-one", authorName: "Example author" }],
  library: [
    { _id: "source-one", categoryKeys: ["domain_design", "product_design"] },
    { _id: "legacy", tags: ["User research", "unclassified topic"] },
  ],
  sources: {
    "source-one": {
      state: "ready",
      rightsAttested: true,
      generation: 4,
      updatedAt: 12,
      title: "A useful example",
      mediaEvidence: [
        { id: "exact-frame", kind: "frame", startMs: 1200 },
        { id: "unrelated-frame", kind: "frame", startMs: 2200 },
      ],
      analysis: {
        insights: [
          cited,
          {
            ...cited,
            id: "unpaired",
            categories: ["User research"],
            topics: [],
          },
        ],
      },
    },
    notRetained: {
      rightsAttested: false,
      categoryKeys: ["product_design"],
      analysis: { insights: [cited] },
    },
    legacy: {
      state: "ready",
      rightsAttested: true,
      generation: 2,
      updatedAt: 3,
      title: "A research example",
      analysis: {
        insights: [
          { ...cited, id: "tagged", categories: ["User research"], topics: [] },
        ],
      },
    },
    explicitEmpty: { categoryKeys: [], tags: ["Product design"] },
  },
};

describe("private Knowledge snapshot", () => {
  it("uses explicit membership first and captured tag matches for older posts", () => {
    const membership = localCategoryMembership(snapshot);
    expect(membership("source-one")).toEqual(
      new Set(["domain_design", "product_design"]),
    );
    expect(membership("legacy")).toEqual(new Set(["research"]));
    expect(membership("explicitEmpty").size).toBe(0);
    const topics = localKnowledgeTopics(snapshot, "PRODUCT");
    expect(topics.mode).toBe("snapshot");
    expect(
      topics.items.map(({ id, parentId, ideas, posts }) => ({
        id,
        parentId,
        ideas,
        posts,
      })),
    ).toEqual([
      { id: "domain_design", parentId: undefined, ideas: 0, posts: 1 },
      { id: "product_design", parentId: "domain_design", ideas: 1, posts: 1 },
    ]);
  });

  it("keeps the original source revision and evidence reference", () => {
    const detail = localKnowledgeDetail(
      snapshot,
      { topicId: "product_design" },
      new Set([localEvidenceFilename("exact-frame")]),
    );
    expect(detail.members).toHaveLength(1);
    const { evidence } = detail.members[0];
    expect(evidence.reference).toEqual({
      sourceId: "source-one",
      generation: 4,
      revision: 12,
      insightId: "original-insight-id",
    });
    expect(evidence.insight.evidence).toEqual(cited.evidence);
    expect(evidence.preview).toEqual({
      authorName: "Example author",
      frame: { id: "exact-frame", timeMs: 1200 },
    });
  });

  it("omits uncaptured frames and avoids treating an unmatched tag as a post assignment", () => {
    const files = new Set([localEvidenceFilename("unrelated-frame")]);
    const design = localKnowledgeDetail(
      snapshot,
      { topicId: "product_design" },
      files,
    );
    expect(design.members[0].evidence.preview.frame).toBeUndefined();
    const research = localKnowledgeDetail(
      snapshot,
      { topicId: "research" },
      files,
    );
    expect(
      research.members.map(({ evidence }) => evidence.reference.insightId),
    ).toEqual(["tagged"]);
  });
});
