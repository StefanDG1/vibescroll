import { notFound } from "next/navigation";
import { AccountPageFrame } from "@/components/account-layout";
import { KnowledgeLibrary } from "@/components/knowledge-library";
import { api, backend } from "@/lib/backend";
import type { Id } from "../../../../../../../convex/_generated/dataModel";

export default async function KnowledgeMaintenancePage({
  params,
}: {
  params: Promise<{ org: string }>;
}) {
  const { org } = await params;
  const client = await backend();
  const organizationId = org as Id<"organizations">;
  const organization = await client.query(api.organizations.details, { organizationId });
  if (!["owner", "admin"].includes(organization.role)) notFound();
  const repositories = await client.query(api.product.repositories, { organizationId });
  return (
    <AccountPageFrame
      title="Knowledge maintenance"
      back={{ href: `/app/${org}/settings`, label: "Workspace settings" }}
    >
      <KnowledgeLibrary
        organizationId={org}
        repositories={repositories}
        section="topics"
        maintenance
        demo={false}
        readOnly={false}
      />
    </AccountPageFrame>
  );
}
