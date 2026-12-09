import "server-only";
import { suggestProjects } from "./project-suggestions";
import { backend, api } from "./backend";
import { loadLibraryPage } from "./library-query";
import type { Id } from "../../../convex/_generated/dataModel";
import { usageOverview } from "../../../packages/billing/usage-overview";

// The Save action exists on every workspace view, including metadata-only
// lists. Supply its bounded task settings without fetching full post analyses.
export async function workspaceData(
  args: Parameters<typeof workspaceViewData>[0],
) {
  const c = await backend();
  const data = await workspaceViewData(args, c);
  if (
    args.view === "shared" ||
    ("role" in data && data.role === "viewer") ||
    ("aiPreference" in data && data.aiPreference)
  )
    return data;
  const aiPreference = await c.query(api.aiPreferences.read, {
    organizationId: args.org as Id<"organizations">,
  });
  return { ...data, aiPreference };
}

async function workspaceViewData(
  {
    org,
    view = "",
    search = "",
    filter = "",
    category = "",
    sort = "newest",
    uploaded,
    sourceId,
    proposalId,
    compactHome = false,
    seedLibrary = false,
    sharedSourceId,
    sharedGrantId,
  }: {
    org: string;
    view?: string;
    search?: string;
    filter?: string;
    category?: string;
    sort?: string;
    uploaded?: string;
    sourceId?: string;
    proposalId?: string;
    compactHome?: boolean;
    seedLibrary?: boolean;
    sharedSourceId?: string;
    sharedGrantId?: string;
  },
  c: Awaited<ReturnType<typeof backend>>,
) {
  const organizationId = org as Id<"organizations">;
  if (view === "capture") {
    const [organization, devices, aiPreference] = await Promise.all([
      c.query(api.organizations.details, { organizationId }),
      c.query(api.devices.list, { organizationId }),
      c.query(api.aiPreferences.read, { organizationId }),
    ]);
    return {
      workspaceSlice: "capture" as const,
      role: organization.role,
      devices,
      aiPreference,
      sources: [],
      repositories: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: null,
    };
  }
  if (view === "trends") {
    const [organization, recentPosts] = await Promise.all([
      c.query(api.organizations.details, { organizationId }),
      c.query(api.posts.recent, { organizationId }),
    ]);
    return {
      workspaceSlice: "usage" as const,
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      recentPosts,
      sources: [],
      repositories: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: null,
    };
  }
  if (view === "account" || view === "menu") {
    const organization = await c.query(api.organizations.details, {
      organizationId,
    });
    return {
      workspaceSlice: "usage" as const,
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      sources: [],
      repositories: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: null,
    };
  }
  if (view === "usage") {
    const [organization, usage] = await Promise.all([
      c.query(api.organizations.details, { organizationId }),
      c.query(api.product.usage, { organizationId }),
    ]);
    return {
      workspaceSlice: "usage" as const,
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      sources: [],
      repositories: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: usageOverview(usage),
    };
  }
  if (view === "shared") {
    const [organization, sharedKnowledge] = await Promise.all([
      c.query(api.organizations.details, { organizationId }),
      c.query(api.knowledgeGrants.shared, { organizationId }),
    ]);
    let selectedSharedKnowledge;
    let sharedKnowledgeError;
    if (sharedSourceId && sharedGrantId) {
      try {
        selectedSharedKnowledge = await c.query(
          api.knowledgeGrants.fetchShared,
          {
            organizationId,
            sourceId: sharedSourceId as Id<"sources">,
            grantId: sharedGrantId as Id<"teamKnowledgeGrants">,
          },
        );
      } catch {
        sharedKnowledgeError =
          "This shared source is unavailable or changed. Check the current sharing list.";
      }
    }
    return {
      selectedSharedKnowledge,
      sharedKnowledgeError,
      role: organization.role,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      compact: false,
      sources: [],
      repositories: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: null,
      sharedKnowledge,
    };
  }
  if (!view || view === "home") {
    const [home, recentPosts] = await Promise.all([
      c.query(api.dashboard.home, { organizationId, preview: compactHome }),
      c.query(api.posts.recent, { organizationId, readyOnly: true }),
    ]);
    if (home.ready) return { ...home, recentPosts };
  }
  if (view === "library" || view === "posts") {
    const [context, categories, aiPreference, page] = await Promise.all([
      c.query(api.product.libraryContext, { organizationId }),
      c.query(api.categories.list, { organizationId }),
      c.query(api.aiPreferences.read, { organizationId }),
      seedLibrary && (view === "posts" || search || filter || category || uploaded || sort !== "newest")
        ? loadLibraryPage(c, {
            organizationId,
            query: search || undefined,
            state: filter || undefined,
            category: category || undefined,
            sort,
            uploaded,
          }).catch(() => null)
        : null,
    ]);
    return {
      ...context,
      workspaceSlice: "library" as const,
      compact: false,
      categories,
      aiPreference,
      sources: page?.items ?? [],
      ...(page ? { libraryNext: page.next } : {}),
      runs: [],
      usage: null,
    };
  }
  if (view === "inbox") {
    const [organization, overview, proposals, connections] = await Promise.all([
      c.query(api.organizations.details, { organizationId }),
      c.query(api.product.overview, { organizationId, includeCounts: false }),
      c.query(api.product.proposals, { organizationId }),
      c.query(api.jobs.connections, { organizationId }),
    ]);
    return {
      workspaceSlice: "activity" as const,
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      sources: [],
      repositories: [],
      proposals,
      runs: [],
      notifications: overview.notifications,
      connections,
      usage: null,
    };
  }
  if (view === "source") {
    if (!sourceId) throw Error("Source unavailable.");
    const id = sourceId as Id<"sources">;
    const [organization, detail, devices, aiPreference] = await Promise.all([
      c.query(api.organizations.details, { organizationId }),
      c.query(api.product.detail, {
        id,
        organizationId,
        includePostProjects: true,
      }),
      c.query(api.devices.list, { organizationId }),
      c.query(api.aiPreferences.read, { organizationId }),
    ]);
    const { postProjects, ...selectedSource } = detail;
    const [repositories, recommendations] = postProjects
      ? [postProjects.repositories, postProjects.suggestions]
      : await Promise.all([
          c.query(api.product.repositories, { organizationId }),
          c
            .query(api.projectRecommendations.read, {
              organizationId,
              sourceId: id,
            })
            .catch(() => null),
        ]);
    return {
      workspaceSlice: "source" as const,
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      selectedSource,
      projectSuggestions:
        recommendations ?? suggestProjects(selectedSource, repositories),
      repositories: repositories.map(
        ({ _id, fullName, enabled, confirmed, status }) => ({
          _id,
          fullName,
          enabled,
          confirmed,
          status,
        }),
      ),
      devices,
      aiPreference,
      sources: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: null,
    };
  }
  if (view === "connections") {
    const [organization, customerRoutes, connections, aiPreference] =
      await Promise.all([
        c.query(api.organizations.details, { organizationId }),
        c.query(api.jobs.customerRoutes, { organizationId }),
        c.query(api.jobs.connections, { organizationId }),
        c.query(api.aiPreferences.read, { organizationId }),
      ]);
    return {
      workspaceSlice: "connections" as const,
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      sources: [],
      repositories: [],
      proposals: [],
      runs: [],
      notifications: [],
      usage: null,
      customerRoutes,
      connections,
      aiPreference,
    };
  }
  if (view === "proposal") {
    if (!proposalId) throw Error("Proposal unavailable.");
    const [organization, selectedProposal] = await Promise.all([
      c.query(api.organizations.details, { organizationId }),
      c.query(api.product.proposal, { id: proposalId as Id<"proposals"> }),
    ]);
    if (selectedProposal.organizationId !== organizationId)
      throw Error("Proposal unavailable.");
    const isChatProposal =
      selectedProposal.detail?.schemaVersion === "chat-project-proposal-v1";
    const canReviewExecution =
      !isChatProposal &&
      selectedProposal.review === "accepted" &&
      organization.role !== "viewer";
    const [devices, projectSuggestions, overview, usage, customerRoutes] = await Promise.all([
      isChatProposal
        ? Promise.resolve([])
        : c.query(api.devices.list, { organizationId }),
      isChatProposal
        ? c
            .query(api.projectRecommendations.read, {
              organizationId,
              sourceId: selectedProposal.sourceId,
            })
            .catch(() => undefined)
        : Promise.resolve(undefined),
      isChatProposal
        ? Promise.resolve(undefined)
        : c.query(api.product.overview, { organizationId, includeCounts: false }),
      canReviewExecution
        ? c.query(api.product.usage, { organizationId })
        : Promise.resolve(null),
      canReviewExecution
        ? c.query(api.jobs.customerRoutes, { organizationId })
        : Promise.resolve(undefined),
    ]);
    return {
      workspaceSlice: "proposal" as const,
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      selectedProposal,
      projectSuggestions,
      sources: [],
      repositories: [],
      proposals: [],
      runs: overview?.runs.filter((run) => run.proposalId === selectedProposal._id) ?? [],
      notifications: [],
      usage,
      customerRoutes,
      devices,
    };
  }
  if (view === "projects" || view === "plans" || view === "proposals") {
    const [organization, proposals, repositories, projects, devices, githubChoices] =
      await Promise.all([
        c.query(api.organizations.details, { organizationId }),
        c.query(api.product.proposals, { organizationId }),
        c.query(api.product.repositories, { organizationId }),
        view === "projects"
          ? c.query(api.projects.list, { organizationId })
          : Promise.resolve([]),
        view === "projects"
          ? c.query(api.devices.list, { organizationId })
          : Promise.resolve([]),
        view === "projects"
          ? c.query(api.githubLinks.choices, { organizationId })
          : Promise.resolve([]),
      ]);
    return {
      workspaceSlice:
        view === "projects" ? ("projects" as const) : ("plans" as const),
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      sources: [],
      repositories:
        view === "projects"
          ? repositories
          : repositories.map(({ _id, fullName }) => ({ _id, fullName })),
      projects,
      proposals,
      devices,
      githubChoices,
      runs: [],
      notifications: [],
      usage: null,
    };
  }
  if (view === "runs" || view === "improvements") {
    const [organization, overview, repositories, proposals, usage, customerRoutes] =
      await Promise.all([
        c.query(api.organizations.details, { organizationId }),
        c.query(api.product.overview, { organizationId, includeCounts: false }),
        c.query(api.product.repositories, { organizationId }),
        c.query(api.product.proposals, { organizationId }),
        view === "improvements"
          ? c.query(api.product.usage, { organizationId })
          : Promise.resolve(null),
        view === "improvements"
          ? c.query(api.jobs.customerRoutes, { organizationId })
          : Promise.resolve(undefined),
      ]);
    return {
      compact: false,
      workspaceName: organization.name,
      privateLibrary: organization.private,
      soloWorkspace: organization.solo,
      role: organization.role,
      sources: [],
      repositories: repositories.map(({ _id, fullName }) => ({ _id, fullName })),
      proposals,
      runs: overview.runs,
      notifications: overview.notifications,
      usage,
      customerRoutes,
    };
  }
  const [
    library,
    repositories,
    proposals,
    overview,
    usage,
    devices,
    githubChoices,
    organization,
    customerRoutes,
    connections,
    aiPreference,
    categories,
    selectedSource,
  ] = await Promise.all([
    loadLibraryPage(c, {
      organizationId,
      query: search || undefined,
      state: filter || undefined,
      category: category || undefined,
      sort,
      uploaded,
    }),
    c.query(api.product.repositories, { organizationId }),
    c.query(api.product.proposals, { organizationId }),
    c.query(api.product.overview, { organizationId, includeCounts: false }),
    c.query(api.product.usage, { organizationId }),
    c.query(api.devices.list, { organizationId }),
    c.query(api.githubLinks.choices, { organizationId }),
    c.query(api.organizations.details, { organizationId }),
    c.query(api.jobs.customerRoutes, { organizationId }),
    c.query(api.jobs.connections, { organizationId }),
    c.query(api.aiPreferences.read, { organizationId }),
    c.query(api.categories.list, { organizationId }),
    sourceId
      ? c
          .query(api.product.detail, {
            id: sourceId as Id<"sources">,
            organizationId,
          })
          .catch(() => null)
      : Promise.resolve(null),
  ]);
  const selectedProposal = proposalId
    ? await c
        .query(api.product.proposal, { id: proposalId as Id<"proposals"> })
        .catch(() => null)
    : null;
  if (selectedProposal && selectedProposal.organizationId !== organizationId)
    throw new Error("Proposal unavailable.");
  return {
    workspaceName: organization.name,
    privateLibrary: organization.private,
    soloWorkspace: organization.solo,
    role: organization.role,
    compact: false,
    sources: library.items,
    categories,
    libraryNext: library.next,
    repositories,
    proposals,
    runs: overview.runs,
    notifications: overview.notifications,
    usage,
    devices,
    githubChoices,
    customerRoutes,
    connections,
    aiPreference,
    selectedSource,
    selectedProposal,
    measured: overview.measured,
  };
}
