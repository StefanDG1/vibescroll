"use client";
import Image from "next/image";
import Link from "next/link";
import type { ComponentProps } from "react";
import { ProposalArtifactCore } from "./proposal-artifact-core";
import { ProjectMark } from "../project-mark";

/** Website navigation and images stay outside the shared plan presentation. */
export function ProposalArtifact({
  showRepositoryIcon = true,
  ...props
}: ComponentProps<typeof ProposalArtifactCore> & {
  showRepositoryIcon?: boolean;
}) {
  return (
    <ProposalArtifactCore
      {...props}
      renderBrandIcon={(size) => (
        <Image src="/icon.svg" alt="" width={size} height={size} />
      )}
      renderProjectMark={(name, repositoryId) => (
        <ProjectMark
          name={name}
          repositoryId={showRepositoryIcon ? repositoryId : undefined}
        />
      )}
      renderLink={(href, children) => (
        <Link prefetch={false} href={href}>
          {children}
        </Link>
      )}
    />
  );
}
