import { ArrowUpRight, GitFork, Globe } from "lucide-react";
import {
  postLink,
  type PostResource,
} from "../../../packages/sources/post-resources";
import styles from "./post-resource-card.module.css";

export function PostResourceCard({
  resource,
  note,
  slide = false,
}: {
  resource: PostResource;
  note?: string;
  slide?: boolean;
}) {
  const link = resource.url ? postLink(resource.url) : null;
  const Icon = resource.kind === "repository" ? GitFork : Globe;
  const destination =
    link?.hostname ??
    (resource.kind === "repository"
      ? "Repository mentioned"
      : "Website mentioned");
  const content = (
    <>
      <span className={styles.mark}>
        <Icon size={slide ? 28 : 18} aria-hidden="true" />
      </span>
      <span className={styles.copy}>
        {destination !== resource.name && (
          <span className={styles.domain}>{destination}</span>
        )}
        <strong>{resource.name}</strong>
        {note && <span className={styles.note}>{note}</span>}
      </span>
      {link && (
        <ArrowUpRight className={styles.open} size={19} aria-hidden="true" />
      )}
    </>
  );
  const tile = link ? (
    <a
      className={styles.tile}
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
}: {
  resources?: readonly PostResource[];
  insightId: string;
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
          <PostResourceCard resource={resource} note={note} />
        </li>
      ))}
    </ul>
  );
}

export function PostStandaloneResources({
  resources = [],
  insightIds,
}: {
  resources?: readonly PostResource[];
  insightIds: readonly string[];
}) {
  const attachedIds = new Set(insightIds);
  const standalone = resources.filter(
    (resource) => !resource.insights.some((item) => attachedIds.has(item.insightId)),
  );
  if (!standalone.length) return null;
  return (
    <ul className={styles.list} aria-label="Post resources">
      {standalone.map((resource) => (
        <li key={resource.id}>
          <PostResourceCard resource={resource} />
        </li>
      ))}
    </ul>
  );
}
