import { WorkspaceSubpage } from "@/components/workspace-subpage";
import { ProjectMark } from "@/components/project-mark";
import {
  WorkEmpty,
  WorkNavigation,
  WorkStatus,
} from "@/components/work-screens";
import { workDate } from "@/lib/work-presentation";
import { listProposalStage, proposalStages } from "@/lib/proposal-stage";
import { ExternalLink, FileText, GitBranch } from "lucide-react";
import Link from "next/link";

export function RepositoryProjectDetail({
  org,
  repository,
  proposals,
}: {
  org: string;
  repository: {
    _id: string;
    fullName: string;
    status?: string;
    confirmed?: boolean;
    updatedAt?: number;
    profile?: string;
    profileDraft?: string;
    branch?: string;
    enabled?: boolean;
  };
  proposals: (Parameters<typeof listProposalStage>[0] & {
    _id: string;
    title: string;
    updatedAt?: number;
  })[];
}) {
  const [owner, name] = repository.fullName.split("/");
  const pending = repository.status !== "connected" || !repository.confirmed;
  const updated = workDate(repository.updatedAt);
  const context = repository.confirmed
    ? repository.profile
    : repository.profileDraft;
  return (
    <WorkspaceSubpage org={org} title={name || owner} backTo="projects">
      <WorkNavigation organizationId={org} active="projects" />
      <div className="work-detail project-detail">
        {proposals.length ? (
          <section aria-label="Project proposals">
            <h2 className="work-detail-heading">Proposals</h2>
            <ul className="work-records">
              {proposals.map((proposal) => {
                const stage = listProposalStage(proposal);
                return (
                  <li key={proposal._id}>
                    <Link
                      className="work-record work-record-link"
                      href={`/app/${org}/proposals/${proposal._id}`}
                      prefetch={false}
                    >
                      <span className="work-record-icon">
                        <FileText size={17} aria-hidden="true" />
                      </span>
                      <span className="work-record-body">
                        <strong>{proposal.title}</strong>
                        <small>{workDate(proposal.updatedAt)}</small>
                      </span>
                      <span className="work-record-end">
                        <WorkStatus
                          value={stage}
                          label={proposalStages[stage].label}
                        />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <WorkEmpty
            icon="proposal"
            title="No proposals yet"
            description="Choose this project from an analyzed post to draft a proposal."
            action={
              <Link className="button" href={`/app/${org}/posts`}>
                Browse saved posts
              </Link>
            }
          />
        )}
        <section className="work-detail-card" aria-label="Repository">
          <div className="work-project-identity">
            <ProjectMark
              name={repository.fullName}
              repositoryId={repository.enabled && repository.status === "connected" ? repository._id : undefined}
            />
            <div>
              <h2>Repository</h2>
              <p>
                {repository.fullName}
                {updated && ` · Updated ${updated}`}
              </p>
            </div>
          </div>
          <div className="work-detail-meta">
            <WorkStatus
              value={pending ? "unreviewed" : "connected"}
              label={
                repository.status === "connected"
                  ? pending
                    ? "Context needs review"
                    : "Context reviewed"
                  : "Check connection"
              }
            />
            {repository.branch && (
              <span>
                <GitBranch size={15} aria-hidden="true" /> {repository.branch}
              </span>
            )}
          </div>
          <div className="work-toolbar-actions">
            <Link
              className="button"
              href={`/app/${org}/projects#repository-${repository._id}`}
              prefetch={false}
            >
              Manage repository
            </Link>
            {owner && name && (
              <a
                className="work-inline-action"
                href={`https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open repository <ExternalLink size={15} aria-hidden="true" />
              </a>
            )}
          </div>
        </section>
        <section className="work-detail-card project-context">
          <h2 className="work-detail-heading">Project context</h2>
          {context ? (
            <details>
              <summary>
                Read{" "}
                {repository.confirmed ? "reviewed context" : "context draft"}
              </summary>
              <p>{context}</p>
            </details>
          ) : (
            <p>
              Review this repository’s context before using its project
              recommendations.
            </p>
          )}
        </section>
      </div>
    </WorkspaceSubpage>
  );
}
