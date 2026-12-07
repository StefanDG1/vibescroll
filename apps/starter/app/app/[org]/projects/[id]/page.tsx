import { backend, api } from "@/lib/backend";
import { ProjectForm } from "@/components/project-form";
import { WorkspaceSubpage } from "@/components/workspace-subpage";
import { WorkNavigation } from "@/components/work-screens";
import { RepositoryProjectDetail } from "@/components/repository-project-detail";
import type { Id } from "../../../../../../../convex/_generated/dataModel";

export default async function Page({
  params,
}: {
  params: Promise<{ org: string; id: string }>;
}) {
  const { org, id } = await params;
  const c = await backend(),
    organizationId = org as Id<"organizations">;
  const [repositories, info] = await Promise.all([
    c.query(api.product.repositories, { organizationId }),
    c.query(api.organizations.details, { organizationId }),
  ]);
  const repository = repositories.find((row) => row._id === id);
  if (repository) {
    const proposals = (
      await c.query(api.product.proposals, { organizationId })
    ).filter((row) => row.repositoryId === repository._id);
    return (
      <RepositoryProjectDetail
        org={org}
        repository={repository}
        proposals={proposals}
      />
    );
  }
  const p = await c.query(api.projects.get, {
    organizationId,
    id: id as Id<"projects">,
  });
  return (
    <WorkspaceSubpage org={org} title={p.name} backTo="projects">
      <WorkNavigation organizationId={org} active="projects" />
      {["member", "viewer"].includes(info.role) ? (
        <p className="work-project-description">
          {p.description || "No description yet."}
        </p>
      ) : (
        <ProjectForm organizationId={org} project={p} />
      )}
    </WorkspaceSubpage>
  );
}
