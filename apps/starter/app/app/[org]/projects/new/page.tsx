import { ProjectRepositoryPicker } from "@/components/project-repository-picker";
import { WorkspaceSubpage } from "@/components/workspace-subpage";
import { WorkNavigation } from "@/components/work-screens";
import { backend, api } from "@/lib/backend";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import { redirect } from "next/navigation";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ github?: string }>;
}) {
  const { org } = await params;
  const client = await backend();
  const organizationId = org as Id<"organizations">;
  const organization = await client.query(api.organizations.details, { organizationId });
  if (!["owner", "admin"].includes(organization.role)) redirect(`/app/${org}/projects`);
  const [repositories, choices, localPreview] = await Promise.all([
    client.query(api.product.repositories, { organizationId }),
    client.query(api.githubLinks.choices, { organizationId }),
    localSnapshotRequest(),
  ]);
  return (
    <WorkspaceSubpage org={org} title="Add a project" backTo="projects">
      <WorkNavigation organizationId={org} active="projects" />
      {(await searchParams).github === "failed" && (
        <p role="alert">GitHub could not be connected. Try connecting your account again.</p>
      )}
      <ProjectRepositoryPicker organizationId={org} repositories={repositories} choices={choices} readOnly={localPreview} />
    </WorkspaceSubpage>
  );
}
