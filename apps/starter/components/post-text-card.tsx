import { Fragment } from "react";
import { ArrowUpRight } from "lucide-react";
import { findPostLinks } from "../../../packages/sources/post-resources";
import styles from "./post-text-card.module.css";

type LinkPart = ReturnType<typeof findPostLinks>[number];

function PostLink({ link, preview }: { link: LinkPart; preview?: boolean }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className={preview ? styles.preview : styles.link}
    >
      {preview ? (
        <>
          <span>
            <strong>{link.name}</strong>
            {link.name !== link.hostname && <small>{link.hostname}</small>}
          </span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </>
      ) : (
        link.text
      )}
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
}: {
  text: string;
  embedded?: boolean;
}) {
  // When the author gives a link its own line, turn that line into a single
  // preview target. Its label comes from the destination, without a fetch.
  const lines = text.trim().split(/\r?\n/);
  const standalone = lines.findIndex(
    (line) => findPostLinks(line.trim())[0]?.text === line.trim(),
  );
  const featured =
    standalone < 0 ? undefined : findPostLinks(lines[standalone].trim())[0];
  return (
    <section
      className={styles.card}
      data-text-poster
      data-embedded={embedded || undefined}
      data-scroll-within-post
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Let keyboard readers scroll a long post.
      tabIndex={0}
      aria-label="Post text"
    >
      <span className={styles.copy}>
        {featured ? (
          <>
            <PostLinkText
              text={lines.slice(0, standalone).join("\n").trimEnd()}
            />
            <PostLink link={featured} preview />
            <PostLinkText
              text={lines
                .slice(standalone + 1)
                .join("\n")
                .trimStart()}
            />
          </>
        ) : (
          <PostLinkText text={text.trim()} />
        )}
      </span>
    </section>
  );
}
