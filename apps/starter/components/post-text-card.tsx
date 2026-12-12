"use client";

import { Fragment, useState } from "react";
import { ArrowUpRight, Globe } from "lucide-react";
import { findPostLinks } from "../../../packages/sources/post-resources";
import { detectUrlPlatform } from "../lib/platform";
import { useWebsitePreview } from "../lib/use-website-preview";
import { PlatformIcon } from "./platform-icon";
import styles from "./post-text-card.module.css";

type LinkPart = ReturnType<typeof findPostLinks>[number];

export function featuredTextLink(text: string): {
  link?: LinkPart;
  standaloneLine: number;
  lines: string[];
} {
  const lines = text.trim().split(/\r?\n/);
  const standaloneLine = lines.findIndex(
    (line) => findPostLinks(line.trim())[0]?.text === line.trim(),
  );
  if (standaloneLine >= 0) {
    return {
      link: findPostLinks(lines[standaloneLine].trim())[0],
      standaloneLine,
      lines,
    };
  }
  const inline = findPostLinks(text).find(
    (candidate) =>
      !/^(?:x\.com|twitter\.com|t\.co|instagram\.com|tiktok\.com|youtube\.com|youtu\.be)$/i.test(
        candidate.hostname,
      ),
  );
  return { link: inline, standaloneLine: -1, lines };
}

function RichPostLinkCard({
  link,
  enablePreview,
}: {
  link: LinkPart;
  enablePreview: boolean;
}) {
  const preview = useWebsitePreview(link.url, { enabled: enablePreview });
  const [imageFailed, setImageFailed] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);

  const imageUrl = !imageFailed ? preview?.imageUrl : null;
  const faviconUrl = !faviconFailed ? preview?.faviconUrl : null;
  const platform = detectUrlPlatform(link.url);
  const recognizedPlatform =
    platform && platform.kind !== "web" ? platform.kind : null;
  const title = preview?.title || link.name;
  const hostname = preview?.hostname || link.hostname;
  const description = !imageUrl ? preview?.description : null;

  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className={
        imageUrl ? `${styles.preview} ${styles.previewRich}` : styles.preview
      }
      data-website-preview-card={imageUrl ? "rich" : "compact"}
    >
      {imageUrl && (
        <span className={styles.previewMedia}>
          {/* oxlint-disable-next-line nextjs/no-img-element -- Proxied external preview image with runtime error fallback. */}
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        </span>
      )}
      <span className={styles.previewFooter}>
        <span className={styles.previewFavicon} aria-hidden="true">
          {faviconUrl ? (
            /* oxlint-disable-next-line nextjs/no-img-element -- Proxied external site favicon with runtime fallback. */
            <img
              src={faviconUrl}
              alt=""
              width={16}
              height={16}
              loading="lazy"
              onError={() => setFaviconFailed(true)}
            />
          ) : recognizedPlatform ? (
            <PlatformIcon kind={recognizedPlatform} size={15} />
          ) : (
            <Globe size={15} />
          )}
        </span>
        <span className={styles.previewCopy}>
          <strong>{title}</strong>
          {description && (
            <span className={styles.previewDescription}>{description}</span>
          )}
          <small>{hostname}</small>
        </span>
        <ArrowUpRight size={16} aria-hidden="true" className={styles.previewOpen} />
      </span>
    </a>
  );
}

function PostLink({ link }: { link: LinkPart }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.link}
    >
      {link.text}
    </a>
  );
}

export function PostLinkText({ text }: { text: string }) {
  const links = findPostLinks(text);
  const parts = links.map((link, index) => {
    const previous = links[index - 1];
    const before = text.slice(
      previous ? previous.index + previous.text.length : 0,
      link.index,
    );
    return (
      <Fragment key={link.index}>
        {before}
        <PostLink link={link} />
      </Fragment>
    );
  });
  const last = links.at(-1);
  return (
    <>
      {parts}
      {text.slice(last ? last.index + last.text.length : 0)}
    </>
  );
}

/** Reuse the text slide when the reader has no source media to display. */
export function PostTextCard({
  text,
  embedded,
  enableLinkPreview = true,
}: {
  text: string;
  embedded?: boolean;
  enableLinkPreview?: boolean;
}) {
  const { link: featured, standaloneLine, lines } = featuredTextLink(text);
  const beforeStandalone =
    standaloneLine >= 0 ? lines.slice(0, standaloneLine).join("\n").trimEnd() : "";
  const afterStandalone =
    standaloneLine >= 0 ? lines.slice(standaloneLine + 1).join("\n").trimStart() : "";

  return (
    <section
      className={styles.card}
      data-text-poster
      data-embedded={embedded || undefined}
      data-scroll-within-post={!embedded || undefined}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Let keyboard readers scroll a long standalone post.
      tabIndex={embedded ? undefined : 0}
      aria-label="Post text"
    >
      <div className={styles.copy}>
        {featured && standaloneLine >= 0 ? (
          <>
            {beforeStandalone && (
              <div className={styles.body}>
                <PostLinkText text={beforeStandalone} />
              </div>
            )}
            <RichPostLinkCard
              key={featured.url}
              link={featured}
              enablePreview={enableLinkPreview}
            />
            {afterStandalone && (
              <div className={styles.body}>
                <PostLinkText text={afterStandalone} />
              </div>
            )}
          </>
        ) : (
          <>
            <div className={styles.body}>
              <PostLinkText text={text.trim()} />
            </div>
            {featured && (
              <RichPostLinkCard
                key={featured.url}
                link={featured}
                enablePreview={enableLinkPreview}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
