import { expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { onboardingState } from "../convex/onboardingSchema";
import { productTables } from "../convex/productSchema";
import { assistantTables } from "../convex/assistantSchema";
import { publicTables } from "../convex/publicSchema";
import { cloudCatalogTables } from "../convex/cloudCatalogSchema";
import { preparedAnalysisTables } from "../convex/preparedAnalysisSchema";
import schema from "../convex/schema";
import { proposalLoopTables } from "../convex/proposalLoopSchema";
import { postEngagementTables } from "../convex/postEngagementSchema";
import { projectRecommendationTables } from "../convex/projectRecommendationSchema";
import { billingRiskTables } from "../convex/billingRiskSchema";
import { providerFundingTables } from "../convex/providerFundingSchema";
import { workspaceSearchTables } from "../convex/workspaceSearchSchema";
import { librarySpacesTables } from "../convex/librarySpacesSchema";
import {
  cloudSaveDefaults,
  cloudSaveIntent,
} from "../convex/workCloudSaveSchema";
import { sourceType, retrievalState } from "../convex/sourceSchema";
import {
  revertEvidenceValidator,
  revertStatusValidator,
} from "../convex/lib/prObservation";
import { readFileSync } from "node:fs";
const base = "346b718baf91ba9847fbb707be7bbe069df57257";
it("preserves historical schemas/config while admitting reviewed empty proposal/engagement tables and components", () => {
  // The new vector table starts empty. Historical product table definitions
  // and the two retired search indexes are checked individually below.
  expect(Object.keys(schema.tables)).toHaveLength(113);
  expect(
    (schema.tables.users as any).export().documentType.value.onboarding,
  ).toEqual({
    fieldType: (defineTable({ value: onboardingState }) as any).export()
      .documentType.value.value.fieldType,
    optional: true,
  });
  expect(Object.keys(workspaceSearchTables).sort()).toEqual([
    "workspaceSearchDocuments",
    "workspaceSearchOrigins",
    "workspaceSearchState",
    "workspaceSearchVectors",
  ]);
  expect(
    (workspaceSearchTables.workspaceSearchDocuments as any).export()
      .searchIndexes,
  ).toEqual([
    {
      indexDescriptor: "search_text",
      searchField: "searchText",
      filterFields: [
        "organizationId",
        "kind",
        "creatorKey",
        "personal",
        "business",
      ],
    },
  ]);
  expect(
    (workspaceSearchTables.workspaceSearchVectors as any).export()
      .vectorIndexes,
  ).toEqual([
    {
      indexDescriptor: "semantic",
      vectorField: "embedding",
      dimensions: 384,
      filterFields: ["searchableWorkspace"],
    },
  ]);
  expect(Object.keys(providerFundingTables).sort()).toEqual([
    "providerFundingPools",
    "providerFundingReservations",
  ]);
  expect(
    (providerFundingTables.providerFundingPools as any).export().indexes,
  ).toEqual([{ indexDescriptor: "by_pool", fields: ["pool"] }]);
  expect(
    (providerFundingTables.providerFundingReservations as any).export().indexes,
  ).toEqual([
    { indexDescriptor: "by_pool_operation", fields: ["pool", "operationKey"] },
  ]);
  expect(Object.keys(billingRiskTables)).toEqual(["billingRiskHolds"]);
  expect((billingRiskTables.billingRiskHolds as any).export().indexes).toEqual([
    { indexDescriptor: "by_key", fields: ["key"] },
    { indexDescriptor: "by_org_state", fields: ["organizationId", "state"] },
    { indexDescriptor: "by_state", fields: ["state"] },
  ]);
  expect(Object.keys(projectRecommendationTables)).toEqual([
    "projectRecommendationPreferences",
  ]);
  expect(
    (
      projectRecommendationTables.projectRecommendationPreferences as any
    ).export().indexes,
  ).toEqual([
    {
      indexDescriptor: "by_pair",
      fields: ["organizationId", "userId", "repositoryId"],
    },
    { indexDescriptor: "by_user", fields: ["userId"] },
    { indexDescriptor: "by_org", fields: ["organizationId"] },
  ]);
  expect(Object.keys(postEngagementTables)).toEqual(["postEngagement"]);
  expect((postEngagementTables.postEngagement as any).export().indexes).toEqual(
    [
      { indexDescriptor: "by_user_key", fields: ["userId", "key"] },
      { indexDescriptor: "by_key", fields: ["key"] },
      { indexDescriptor: "by_user", fields: ["userId"] },
      {
        indexDescriptor: "by_key_like_time",
        fields: ["key", "liked", "likeUpdatedAt"],
      },
      { indexDescriptor: "by_key_save_time", fields: ["key", "savedAt"] },
    ],
  );
  expect(Object.keys(proposalLoopTables)).toEqual([
    "proposalOperations",
    "proposalServiceCounters",
  ]);
  expect(
    (proposalLoopTables.proposalOperations as any).export().indexes,
  ).toEqual([
    {
      indexDescriptor: "by_proposal_key",
      fields: ["proposalId", "kind", "key"],
    },
    { indexDescriptor: "by_proposal", fields: ["proposalId"] },
    { indexDescriptor: "by_org", fields: ["organizationId"] },
    { indexDescriptor: "by_policy", fields: ["policyId", "kind"] },
  ]);
  expect(
    (proposalLoopTables.proposalServiceCounters as any).export().indexes,
  ).toEqual([{ indexDescriptor: "by_policy", fields: ["policyId"] }]);
  expect(Object.keys(preparedAnalysisTables)).toEqual(["mediaPreparations"]);
  expect(
    (preparedAnalysisTables.mediaPreparations as any)
      .export()
      .indexes.map((i: any) => i.indexDescriptor),
  ).toEqual([
    "by_org_source_key",
    "by_actor_policy",
    "by_attempt",
    "by_org_source",
  ]);
  expect(
    Object.values(schema.tables).reduce((total, table) => {
      const row = (
        table as unknown as {
          export(): {
            indexes: unknown[];
            searchIndexes: unknown[];
            vectorIndexes: unknown[];
          };
        }
      ).export();
      return (
        total +
        row.indexes.length +
        row.searchIndexes.length +
        row.vectorIndexes.length
      );
    }, 0),
  ).toBe(322);
  expect(Object.keys(cloudCatalogTables).sort()).toEqual([
    "catalogAliases",
    "catalogContributions",
    "catalogFamilies",
  ]);
  const old = execFileSync("git", ["show", `${base}:convex/productSchema.ts`], {
    encoding: "utf8",
  });
  const evaluate = new Function(
    "defineTable",
    "v",
    "sourceType",
    "retrievalState",
    "revertEvidenceValidator",
    "revertStatusValidator",
    old
      .replace(/^import[\s\S]*?;/gm, "")
      .replace("export const productTables =", "return"),
  );
  const before = evaluate(
    defineTable,
    v,
    sourceType,
    retrievalState,
    revertEvidenceValidator,
    revertStatusValidator,
  );
  expect(
    Object.keys(productTables).filter(
      (name) =>
        ![
          "creatorFollows",
          "creatorAccountLinks",
          "creatorWatches",
          "creatorDiscoveries",
          "creatorPoolRuns",
          "creatorCatalogPosts",
        ].includes(name),
    ),
  ).toEqual(Object.keys(before));
  expect((productTables.creatorCatalogPosts as any).export().indexes).toEqual([
    { indexDescriptor: "by_family", fields: ["familyId"] },
    {
      indexDescriptor: "by_creator_caption",
      fields: ["creatorKey", "signature.captionHash"],
    },
    {
      indexDescriptor: "by_creator_published",
      fields: ["creatorKey", "sortAt", "familyId"],
    },
  ]);
  const watch = (productTables.creatorWatches as any).export();
  expect(watch.indexes).toEqual([
    { indexDescriptor: "by_key", fields: ["creatorKey"] },
    { indexDescriptor: "by_profile_url", fields: ["profileUrl"] },
    { indexDescriptor: "by_due", fields: ["dueAt"] },
  ]);
  for (const field of ["profileUrl", "profile", "profileLease", "handle"])
    expect(watch.documentType.value[field].optional).toBe(true);
  const follows = (productTables.creatorFollows as any).export();
  expect(
    follows.indexes.map(
      (index: { indexDescriptor: string }) => index.indexDescriptor,
    ),
  ).toEqual([
    "by_creator_state",
    "by_creator_sponsor",
    "by_actor_workspace_creator",
    "by_org",
  ]);
  for (const [name, table] of Object.entries(productTables)) {
    if (
      [
        "creatorFollows",
        "creatorAccountLinks",
        "creatorWatches",
        "creatorDiscoveries",
        "creatorPoolRuns",
        "creatorCatalogPosts",
      ].includes(name)
    )
      continue;
    const current = (table as any).export(),
      prior = before[name].export();
    if (name === "sources" || name === "sourceCategories") {
      const retired = name === "sources" ? "source_search" : "category_search";
      expect(
        prior.searchIndexes.map(
          (index: { indexDescriptor: string }) => index.indexDescriptor,
        ),
      ).toContain(retired);
      expect(
        current.searchIndexes.some(
          (index: { indexDescriptor: string }) =>
            index.indexDescriptor === retired,
        ),
      ).toBe(false);
      prior.searchIndexes = prior.searchIndexes.filter(
        (index: { indexDescriptor: string }) =>
          index.indexDescriptor !== retired,
      );
    }
    if (name === "assets") {
      expect(current.documentType.value.sourceGeneration).toEqual({
        fieldType: { type: "number" },
        optional: true,
      });
      delete current.documentType.value.sourceGeneration;
    }
    if (name !== "sources") {
      expect(current).toEqual(prior);
      continue;
    }
    const nextFields = current.documentType.value,
      oldFields = prior.documentType.value;
    expect(nextFields.postHeadline).toEqual({
      fieldType: (defineTable({ value: v.object({
        text: v.string(),
        generation: v.number(),
        analysisVersionId: v.optional(v.id("analysisVersions")),
      }) }) as any).export().documentType.value.value.fieldType,
      optional: true,
    });
    delete nextFields.postHeadline;
    current.indexes = current.indexes.filter(
      (index: { indexDescriptor: string }) =>
        ![
          "by_org_platform_post",
          "by_org_creator",
          "by_org_creator_content",
        ].includes(index.indexDescriptor),
    );
    expect(nextFields.workCloudSaveIntent).toEqual({
      fieldType: (defineTable({ value: cloudSaveIntent }) as any).export()
        .documentType.value.value.fieldType,
      optional: true,
    });
    delete nextFields.workCloudSaveIntent;
    for (const field of [
      "cloudRetryReceipts",
      "creator",
      "platformPostKey",
      "catalogStatus",
      "catalogPolicy",
      "catalogWait",
      "resultRetention",
      "selectedAnalysisVersionId",
      "analysisSelectionRevision",
      "pendingAnalysisAttemptId",
      "pendingAnalysisAttemptState",
      "nextAnalysisVersionNumber",
      "selectedAnalysisSummary",
      "selectedAnalysisInsightCount",
      "selectedAnalysisMainPoints",
    ]) {
      expect(nextFields[field]?.optional).toBe(true);
      delete nextFields[field];
    }
    for (const [field, type] of [
      ["title", "string"],
      ["authorName", "string"],
      ["durationSeconds", "number"],
    ]) {
      expect(nextFields.linkPreview.fieldType.value[field]).toEqual({
        fieldType: { type },
        optional: true,
      });
      delete nextFields.linkPreview.fieldType.value[field];
    }
    expect(nextFields.linkPreview.fieldType.value.origin).toEqual({
      fieldType: {
        type: "union",
        value: [
          { type: "literal", value: "page" },
          { type: "literal", value: "extractor" },
        ],
      },
      optional: true,
    });
    delete nextFields.linkPreview.fieldType.value.origin;
    const union = nextFields.personalAnalysis.fieldType.value;
    const paired = structuredClone(union[0]);
    delete paired.value.executor;
    expect(paired).toEqual(oldFields.personalAnalysis.fieldType);
    expect(union[1].value.executor.fieldType).toEqual({
      type: "literal",
      value: "work_cloud",
    });
    const media = union[1].value.cloud.fieldType.value[1].value;
    expect(media.schemaVersion.fieldType).toEqual({
      type: "union",
      value: [
        { type: "literal", value: "work-cloud-media-v2" },
        { type: "literal", value: "work-cloud-media-v3" },
      ],
    });
    const repair = media.media.fieldType.value.evidenceRepair;
    expect(repair.optional).toBe(true);
    expect(Object.keys(repair.fieldType.value)).toEqual([
      "state",
      "actor",
      "grantId",
      "grantVersion",
      "preparationHash",
      "approvedAt",
      "expiresAt",
      "leaseUntil",
      "rawMediaDeleteBy",
      "taskId",
      "leaseTokenHash",
      "consentId",
    ]);
    delete nextFields.orderedMedia;
    nextFields.personalAnalysis = oldFields.personalAnalysis;
    expect(current).toEqual(prior);
  }
  for (const file of [
    "schema.ts",
    "sourceSchema.ts",
    "knowledgeSchema.ts",
    "improvementSchema.ts",
    "libraryScanSchema.ts",
    "dashboardSchema.ts",
    "localLibrarySchema.ts",
    "pilotPaymentSchema.ts",
    "convex.config.ts",
    "crons.ts",
  ]) {
    const content = readFileSync(`convex/${file}`, "utf8").replace(
      /\r\n/g,
      "\n",
    );
    expect(
      file === "schema.ts"
        ? content
            .replace(
              'import { onboardingState } from "./onboardingSchema";\n',
              "",
            )
            .replace("    onboarding: v.optional(onboardingState),\n", "")
            .replace(
              /^    managedPostDefaults: v\.optional\([\s\S]*?(?=^    defaultWorkspaceId)/m,
              "",
            )
            .replace(
              'import { workspaceSearchTables } from "./workspaceSearchSchema";\n',
              "",
            )
            .replace("  ...workspaceSearchTables,\n", "")
            .replace(
              'import { providerFundingTables } from "./providerFundingSchema";\n',
              "",
            )
            .replace("  ...providerFundingTables,\n", "")
            .replace(
              'import { billingRiskTables } from "./billingRiskSchema";\n',
              "",
            )
            .replace("  ...billingRiskTables,\n", "")
            .replace(
              'import { projectRecommendationTables } from "./projectRecommendationSchema";\n',
              "",
            )
            .replace("  ...projectRecommendationTables,\n", "")
            .replace(
              'import { postEngagementTables } from "./postEngagementSchema";\n',
              "",
            )
            .replace("  ...postEngagementTables,\n", "")
            .replace(
              'import { proposalLoopTables } from "./proposalLoopSchema";\n',
              "",
            )
            .replace("  ...proposalLoopTables,\n", "")
            .replace(
              'import { analysisHistoryTables } from "./analysisHistorySchema";\n',
              "",
            )
            .replace("  ...analysisHistoryTables,\n", "")
            .replace(
              'import { cloudCatalogTables } from "./cloudCatalogSchema";\n',
              "",
            )
            .replace("  ...cloudCatalogTables,\n", "")
            .replace(
              'import { preparedAnalysisTables } from "./preparedAnalysisSchema";\n',
              "",
            )
            .replace("  ...preparedAnalysisTables,\n", "")
            .replace("    fullCatalogEnabled: v.optional(v.boolean()),\n", "")
            .replace(
              `    fullCatalogGrant: v.optional(
      v.object({
        source: v.union(v.literal("operator"), v.literal("billing_addon")),
        grantedAt: v.number(),
        expiresAt: v.optional(v.number()),
        revokedAt: v.optional(v.number()),
        billingSubscriptionId: v.optional(v.string()),
        reason: v.string(),
      }),
    ),
`,
              "",
            )
            .replace(
              '    memberSubscriptionPolicy: v.optional(v.literal("individual_pro_v1")),\n',
              "",
            )
        : file === "convex.config.ts"
          ? content
              .replace(
                'import agent from "@convex-dev/agent/convex.config.js";\n',
                "",
              )
              .replace("app.use(agent);\n", "")
              .replace(
                'import shardedCounter from "@convex-dev/sharded-counter/convex.config.js";\n',
                "",
              )
              .replace("app.use(shardedCounter);\n", "")
          : file === "crons.ts"
            ? content.replace(
                'crons.interval(\n  "Check reviewed creator feeds",\n  { minutes: 15 },\n  internal.creatorDiscovery.schedule,\n  {},\n);\n',
                "",
              )
            : content,
    ).toBe(
      execFileSync("git", ["show", `${base}:convex/${file}`], {
        encoding: "utf8",
      }).replace(/\r\n/g, "\n"),
    );
  }
  const oldPublic = execFileSync(
    "git",
    ["show", `${base}:convex/publicSchema.ts`],
    { encoding: "utf8" },
  );
  const beforePublic = new Function(
    "defineTable",
    "v",
    oldPublic.replace(/^import[\s\S]*?;/gm, "").replace(/^export /gm, "") +
      ";return publicTables;",
  )(defineTable, v);
  expect(Object.keys(publicTables)).toEqual(Object.keys(beforePublic));
  for (const [name, table] of Object.entries(publicTables)) {
    const current = (table as any).export(),
      prior = beforePublic[name].export();
    if (name === "publicArtifacts" || name === "publicImports") {
      expect(current.documentType.type).toBe("union");
      expect(current.documentType.value).toHaveLength(2);
      expect(current.documentType.value[0]).toEqual(prior.documentType);
      expect(current.documentType.value[1].value.origin.fieldType).toEqual({
        type: "literal",
        value: "cloud",
      });
      current.documentType = prior.documentType;
    }
    expect(current).toEqual(prior);
  }
  const oldLibrary = execFileSync(
    "git",
    ["show", `${base}:convex/librarySpacesSchema.ts`],
    { encoding: "utf8" },
  );
  const priorLibrary = new Function(
    "defineTable",
    "v",
    oldLibrary.replace(/^import[\s\S]*?;/gm, "").replace(/^export /gm, "") +
      "; return librarySpacesTables;",
  )(defineTable, v);
  expect(Object.keys(librarySpacesTables)).toEqual(Object.keys(priorLibrary));
  for (const [name, table] of Object.entries(librarySpacesTables)) {
    const current = (table as any).export(),
      prior = priorLibrary[name].export();
    if (name === "librarySetup") {
      const oldRoute = prior.documentType.value.processingRoute;
      expect(current.documentType.value.processingRoute).toEqual({
        ...oldRoute,
        fieldType: {
          ...oldRoute.fieldType,
          value: [
            ...oldRoute.fieldType.value,
            { type: "literal", value: "work_cloud" },
          ],
        },
      });
      current.documentType.value.processingRoute = oldRoute;
    }
    if (name === "teamKnowledgeGrants") {
      const fields = current.documentType.value.sources.fieldType.value.value;
      expect(fields.analysisVersionId).toEqual({
        fieldType: { type: "id", tableName: "analysisVersions" },
        optional: true,
      });
      delete fields.analysisVersionId;
    }
    expect(current).toEqual(prior);
  }
  const oldAssistant = execFileSync(
    "git",
    ["show", `${base}:convex/assistantSchema.ts`],
    { encoding: "utf8" },
  );
  const beforeAssistant = new Function(
    "defineTable",
    "v",
    oldAssistant.replace(/^import[\s\S]*?;/gm, "").replace(/^export /gm, "") +
      "; return assistantTables;",
  )(defineTable, v);
  expect(Object.keys(assistantTables)).toEqual(Object.keys(beforeAssistant));
  for (const [name, table] of Object.entries(assistantTables)) {
    const current = (table as any).export(),
      prior = beforeAssistant[name].export();
    if (name === "assistantGrants") {
      expect(current.documentType.value.cloudRequestPolicy).toEqual({
        fieldType: { type: "literal", value: "explicit_per_source_v1" },
        optional: true,
      });
      expect(current.documentType.value.cloudRequestPolicyHash).toEqual({
        fieldType: { type: "string" },
        optional: true,
      });
      expect(current.documentType.value.cloudSaveDefaults).toEqual({
        fieldType: (defineTable({ value: cloudSaveDefaults }) as any).export()
          .documentType.value.value.fieldType,
        optional: true,
      });
      expect(current.documentType.value.contextScope).toEqual({
        fieldType: { type: "literal", value: "all_confirmed" },
        optional: true,
      });
      delete current.documentType.value.contextScope;
      delete current.documentType.value.cloudSaveDefaults;
      delete current.documentType.value.cloudRequestPolicy;
      delete current.documentType.value.cloudRequestPolicyHash;
    }
    if (name === "assistantSubscriptions" || name === "assistantDeliveries") {
      const literal = (value: string) => ({ type: "literal", value });
      const eventField = (value: string, optional = false) => ({
        fieldType: literal(value),
        optional,
      });
      const legacy = structuredClone(prior.documentType);
      legacy.value.eventName = eventField("analysis_completed", true);
      const profile = structuredClone(prior.documentType);
      delete profile.value.sourceId;
      delete profile.value.generation;
      if (name === "assistantSubscriptions") {
        delete profile.value.revision;
        profile.value.eventName = {
          fieldType: {
            type: "union",
            value: [
              literal("work_cloud_waiting"),
              literal("work_cloud_connection_verified"),
              literal("video_link_saved"),
            ],
          },
          optional: false,
        };
        expect(current.documentType).toEqual({
          type: "union",
          value: [legacy, profile],
        });
      } else {
        const waiting = structuredClone(prior.documentType);
        waiting.value.analysisAttemptId = {
          fieldType: { type: "id", tableName: "analysisAttempts" },
          optional: true,
        };
        waiting.value.eventName = {
          fieldType: {
            type: "union",
            value: [literal("work_cloud_waiting"), literal("video_link_saved")],
          },
          optional: false,
        };
        profile.value.eventName = eventField("work_cloud_connection_verified");
        expect(current.documentType).toEqual({
          type: "union",
          value: [legacy, waiting, profile],
        });
        const added = current.indexes.filter(
          (index: { indexDescriptor: string }) =>
            index.indexDescriptor === "by_source_occurrence",
        );
        expect(added).toEqual([
          {
            indexDescriptor: "by_source_occurrence",
            fields: [
              "subscriptionId",
              "sourceId",
              "generation",
              "completedRevision",
            ],
          },
        ]);
        current.indexes = current.indexes.filter(
          (index: { indexDescriptor: string }) =>
            index.indexDescriptor !== "by_source_occurrence",
        );
      }
      // Normalize only the exact, asserted C2 changes. Every legacy field,
      // existing index and other exported table setting must still match.
      current.documentType = prior.documentType;
    }
    expect(current).toEqual(prior);
  }
});
