"use client";

import { useState } from "react";
import Image from "next/image";
import { projectLabel } from "../lib/home-feed";
import styles from "./compact-projects.module.css";

const icons = {
  vibescroll: "/icon.svg",
  kinetexa: "/product/project-icons/kinetexa.svg",
  companynerve: "/product/project-icons/companynerve.svg",
};

type RepositoryChoice = {
  organizationId: string;
  installationId: number;
  providerId: number;
};

export function ProjectMark({
  name,
  repositoryId,
  choice,
}: {
  name: string;
  repositoryId?: string;
  choice?: RepositoryChoice;
}) {
  const [loaded, setLoaded] = useState<string>();
  const label = projectLabel(name);
  const key = label.toLowerCase() as keyof typeof icons;
  const icon = Object.hasOwn(icons, key) ? icons[key] : undefined;
  const id = repositoryId ?? choice?.organizationId;
  const query =
    !repositoryId && choice
      ? `?installationId=${choice.installationId}&providerId=${choice.providerId}`
      : "";
  const src =
    id && /^[a-z0-9]{32}$/.test(id)
      ? `/api/github/project-icon/${id}${query}`
      : undefined;
  const letters = label
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
  return (
    <span className={styles.mark} aria-hidden="true" data-project-mark="">
      {src && (
        <Image
          key={src}
          src={src}
          width={20}
          height={20}
          alt=""
          unoptimized
          style={{
            gridArea: "1 / 1",
            visibility: loaded === src ? "visible" : "hidden",
          }}
          onLoad={() => setLoaded(src)}
          onError={() => setLoaded(undefined)}
        />
      )}
      {loaded === src && src ? null : icon ? (
        <Image
          src={icon}
          width={20}
          height={20}
          alt=""
          unoptimized
          style={{ gridArea: "1 / 1" }}
        />
      ) : (
        <span style={{ gridArea: "1 / 1" }}>{letters || "·"}</span>
      )}
    </span>
  );
}
