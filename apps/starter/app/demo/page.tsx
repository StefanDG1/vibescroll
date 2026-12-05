import { Console } from "@/components/console";
import { readAppThemeBeforePaint } from "@/lib/app-theme-preference";
import { libraryDemoSources } from "@/lib/library-demo";
import fixture from "../../../../fixtures/dashboard.json";
const demoTopics = [
  { key: "product_design", name: "Product design", count: 1, level: "topic" },
  { key: "marketing", name: "Marketing", count: 1, level: "topic" },
  { key: "engineering", name: "Engineering", count: 1, level: "collection" },
];
const sharedPost = {
  grantId: "demo-grant",
  sourceId: "demo-shared-post",
  title: "Workflow notes for a first project",
  state: "ready",
  generation: 1,
  grantVersion: 1,
  expiresAt: Date.UTC(2035, 0, 1),
  sharedBy: "Sample teammate",
};
export const metadata = {
  title: "Labeled workflow demo",
  robots: { index: false, follow: false },
};
export default async function Demo({
  searchParams,
}: {
  searchParams: Promise<{
    uiState?: string;
    view?: string;
    category?: string;
    proposal?: string;
    source?: string;
    sampleShare?: string;
  }>;
}) {
  const params = await searchParams;
  const state = params.uiState;
  const demoState =
    state === "loading" || state === "error" || state === "empty"
      ? state
      : "ready";
  const source =
    demoState === "ready"
      ? libraryDemoSources.find((s) => s._id === params.source)
      : undefined;
  const sharedSample = params.view === "shared" && demoState === "ready";
  const showShare = sharedSample && ["sample", "detail"].includes(params.sampleShare ?? "");
  const demo = (
    <Console
      key={[demoState, params.view, source?._id, params.proposal, params.sampleShare, params.category].join(":")}
      demo
      readOnly
      initialCategory={params.view === "posts" ? params.category : undefined}
      initialFilter={params.view === "posts" ? "ready" : undefined}
      initialReviewDraftId={params.proposal}
      initialSource={source}
      demoState={demoState}
      initialView={
        demoState !== "ready"
          ? "library"
          : source
            ? "source"
            : [
                  "library",
                  "posts",
                  "inbox",
                  "trends",
                  "projects",
                  "proposals",
                  "runs",
                  "connections",
                  "account",
                  "shared",
                ].includes(params.view ?? "")
              ? params.view
              : "home"
      }
      initialSearch={demoState === "empty" ? "Synthetic absent source" : ""}
      initial={{
        ...(sharedSample ? {
          workspaceName: "Demo workspace",
          sharedKnowledge: { items: showShare ? [sharedPost] : [], next: null },
          ...(params.sampleShare === "detail" ? {
            selectedSharedKnowledge: {
              ...sharedPost,
              coverage: "text",
              insights: [{
                id: "demo-shared-insight",
                title: "Show an example before setup",
                claim: "Give teammates a useful starting point before asking for configuration.",
                evidence: [{ kind: "Cited excerpt" }],
              }],
            },
          } : params.sampleShare === "revoked" ? {
            sharedKnowledgeError: "Access to this sample post was withdrawn.",
          } : {}),
        } : {}),
        sources:
          demoState === "loading" || demoState === "empty"
            ? []
            : fixture.sources.map((source, index) => ({
                ...source,
                state: source.state ?? "ready",
                ...(demoTopics[index] ? {
                  categoryKeys: [demoTopics[index].key],
                  categoryNames: [demoTopics[index].name],
                } : {}),
                insightCount: source.mainPoints.length,
              })),
        categories: demoTopics,
        repositories:
          demoState === "ready"
            ? [
                {
                  _id: "synthetic-project",
                  providerId: 1,
                  installationId: 1,
                  fullName: "synthetic/demo-planner",
                  enabled: true,
                  confirmed: false,
                  sha: "a".repeat(40),
                  profileVersion: 1,
                  selectionVersion: 1,
                  status: "connected",
                  snapshotPaths: [],
                  profile:
                    "purpose: Synthetic planning app\n\naudience: Example members and administrators\n\nstage: Synthetic demo\n\ngoals: Review tasks\n\nbusinessModel: unknown\n\nconstraints: Synthetic data only\n\nnonGoals: No real execution\n\nroles: Members review tasks; administrators manage the demo workspace.\n\nfeatures: Synthetic task lists and review.\n\njourneys: Open a task, inspect it and choose a next action.\n\nfoundations: This is a labeled example, not customer research.\n\nevidence: Synthetic fixture only; no real repository was read.",
                  snapshotCoverage: {
                    wholeRepository: true,
                    includedFiles: 10,
                    indexedFiles: 10,
                    omittedFiles: 0,
                    inspectedFiles: 4,
                    wordDocuments: 0,
                    baseSha: "a".repeat(40),
                  },
                },
              ]
            : [],
        githubChoices:
          demoState === "ready"
            ? [{ id: 1, installationId: 1, fullName: "synthetic/demo-planner" }]
            : [],
        proposals:
          demoState === "ready"
            ? [
                {
                  _id: "synthetic-review",
                  sourceId: "src_demo_001",
                  repositoryId: "synthetic-project",
                  title: "Preview a useful result before setup",
                  repo: { fullName: "synthetic/demo-planner" },
                  review: "unreviewed",
                  disposition: "relevant",
                  version: 1,
                  baseSha: "a".repeat(40),
                  profileVersion: 1,
                  detail: {
                    schemaVersion: "chat-project-proposal-v1",
                    steps: [
                      "Show a labeled example.",
                      "Keep project setup optional.",
                    ],
                    insightIds: ["synthetic-insight"],
                    currentProblem:
                      "The synthetic setup flow asks for configuration before showing a useful result.",
                    proposedChange:
                      "Show a labeled example first, then offer project setup when the person is ready.",
                    benefitHypothesis:
                      "An example may make the next decision easier to understand. This has not been measured.",
                    risks: [
                      "An example must not appear to be real saved data.",
                    ],
                    acceptanceCriteria: [
                      "Keep the example labeled synthetic.",
                      "Leave account and payment logic unchanged.",
                    ],
                    reason:
                      "Synthetic example only. Inspect the onboarding idea before deciding.",
                  },
                },
                {
                  _id: "synthetic-accepted",
                  sourceId: "src_demo_001",
                  repositoryId: "synthetic-project",
                  title: "Keep setup reversible",
                  review: "accepted",
                  disposition: "relevant",
                  version: 1,
                  baseSha: "a".repeat(40),
                  profileVersion: 1,
                  detail: {
                    reason:
                      "Synthetic review decision. Acceptance does not establish a benefit.",
                  },
                },
              ]
            : [],
        runs:
          demoState === "ready"
            ? [
                {
                  _id: "synthetic-run",
                  proposalId: "synthetic-accepted",
                  repositoryId: "synthetic-project",
                  state: "completed",
                },
              ]
            : [],
        notifications: [],
        usage: null,
      }}
      organizationId="demo"
    />
  );
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: readAppThemeBeforePaint }} />
      {demo}
    </>
  );
}
