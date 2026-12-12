"use client";

import { useState } from "react";
import { ArrowUpRight, GitFork, Globe } from "lucide-react";
import {
  postLink,
  type PostResource,
} from "../../../packages/sources/post-resources";
import { detectUrlPlatform } from "../lib/platform";
import { useWebsitePreview } from "../lib/use-website-preview";
import { PlatformIcon } from "./platform-icon";
import styles from "./post-resource-card.module.css";

export function PostResourceCard({
  resource,
  note,
  slide = false,
  enableLinkPreview = true,
}: {
  resource: PostResource;
  note?: string;
  slide?: boolean;
  enableLinkPreview?: boolean;
}) {
  const link = resource.url ? postLink(resource.url) : null;
  const preview = useWebsitePreview(link?.url, {
    enabled: enableLinkPreview && Boolean(link?.url),
  });
  const [imageFailed, setImageFailed] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);

  const Icon = resource.kind === "repository" ? GitFork : Globe;
  const platform = link?.url ? detectUrlPlatform(link.url) : null;
  const recognizedPlatform =
    platform && platform.kind !== "web" ? platform.kind : null;
  const imageUrl = !imageFailed ? preview?.imageUrl : null;
  const faviconUrl = !faviconFailed ? preview?.faviconUrl : null;
  const destination =
    preview?.hostname ??
    link?.hostname ??
    (resource.kind === "repository"
      ? "Repository mentioned"
      : "Website mentioned");
  const displayName =
    preview?.title &&
    (resource.name === link?.hostname ||
      resource.name.toLowerCase() === destination.toLowerCase())
      ? preview.title
      : resource.name;
  const subtitle = note || preview?.description;

  const content = (
    <>
      {imageUrl ? (
        <span className={styles.thumb} aria-hidden="true">
          {/* oxlint-disable-next-line nextjs/no-img-element -- Proxied external website preview thumbnail with runtime fallback. */}
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        </span>
      ) : (
        <span className={styles.mark} aria-hidden="true">
          {faviconUrl ? (
            /* oxlint-disable-next-line nextjs/no-img-element -- Proxied external site favicon with runtime fallback. */
            <img
              src={faviconUrl}
              alt=""
              width={18}
              height={18}
              loading="lazy"
              onError={() => setFaviconFailed(true)}
            />
          ) : recognizedPlatform ? (
            <PlatformIcon kind={recognizedPlatform} size={slide ? 26 : 18} />
          ) : (
            <Icon size={slide ? 28 : 18} aria-hidden="true" />
          )}
        </span>
      )}
      <span className={styles.copy}>
        {destination !== displayName && (
          <span className={styles.domain}>
            {imageUrl && faviconUrl && (
              /* oxlint-disable-next-line nextjs/no-img-element -- Compact domain favicon next to hostname. */
              <img
                src={faviconUrl}
                alt=""
                width={12}
                height={12}
                className={styles.domainFavicon}
                loading="lazy"
                onError={() => setFaviconFailed(true)}
              />
            )}
            <span>{destination}</span>
          </span>
        )}
        <strong>{displayName}</strong>
        {subtitle && <span className={styles.note}>{subtitle}</span>}
      </span>
      {link && (
        <ArrowUpRight className={styles.open} size={18} aria-hidden="true" />
      )}
    </>
  );
  const tile = link ? (
    <a
      className={
        imageUrl ? `${styles.tile} ${styles.tileRich}` : styles.tile
      }
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
    </a>
  ) : (
    <div className={styles.tile}>{content}</div>
  );
  return slide ? (
    <div className={styles.slide} data-resource-slide>
      {tile}
    </div>
  ) : (
    tile
  );
}

export function PostInsightResources({
  resources = [],
  insightId,
  enableLinkPreview = true,
}: {
  resources?: readonly PostResource[];
  insightId: string;
  enableLinkPreview?: boolean;
}) {
  const attached = resources.flatMap((resource) => {
    const association = resource.insights.find(
      (item) => item.insightId === insightId,
    );
    return association ? [{ resource, note: association.note }] : [];
  });
  if (!attached.length) return null;
  return (
    <ul className={styles.list} aria-label="Insight resources">
      {attached.map(({ resource, note }) => (
        <li key={resource.id}>
          <PostResourceCard
            resource={resource}
            note={note}
            enableLinkPreview={enableLinkPreview}
          />
        </li>
      ))}
    </ul>
  );
}

export function PostStandaloneResources({
  resources = [],
  insightIds,
  excludeUrls = [],
  enableLinkPreview = true,
}: {
  resources?: readonly PostResource[];
  insightIds: readonly string[];
  excludeUrls?: readonly string[];
  enableLinkPreview?: boolean;
}) {
  const attachedIds = new Set(insightIds);
  const excluded = new Set(
    excludeUrls.map((url) => postLink(url)?.id).filter(Boolean),
  );
  const standalone = resources.filter(
    (resource) =>
      !resource.insights.some((item) => attachedIds.has(item.insightId)) &&
      !(resource.url && excluded.has(postLink(resource.url)?.id)),
  );
  if (!standalone.length) return null;
  return (
    <ul className={styles.list} aria-label="Post resources">
      {standalone.map((resource) => (
        <li key={resource.id}>
          <PostResourceCard
            resource={resource}
            enableLinkPreview={enableLinkPreview}
          />
        </li>
      ))}
    </ul>
  );
}
