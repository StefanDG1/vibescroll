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

export function ProjectMark({
  name,
  repositoryId,
}: {
  name: string;
  repositoryId?: string;
}) {
  const [loaded, setLoaded] = useState<string>();
  const label = projectLabel(name);
  const key = label.toLowerCase() as keyof typeof icons;
  const icon = Object.hasOwn(icons, key) ? icons[key] : undefined;
  const src =
    repositoryId && /^[a-z0-9]{32}$/.test(repositoryId)
      ? `/api/github/project-icon/${repositoryId}`
      : undefined;
  const letters = label
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
  return (
    <span className={styles.mark} aria-hidden="true">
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
