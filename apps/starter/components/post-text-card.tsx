import { Fragment } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./post-text-card.module.css";

type LinkPart = { text: string; href: string; hostname: string; label: string };
const urlPattern = /(?<![\p{L}\p{N}_@/:.])(?:https?:\/\/|www\.)[^\s<>"'`]+/giu;

function findLinks(text: string) {
  return [...text.matchAll(urlPattern)].flatMap((match) => {
    let raw = match[0].replace(/[.,!?;:’”]+$/u, "");
    // Keep balanced parentheses in URLs such as wiki article names.
    while (raw.endsWith(")") && raw.split(")").length > raw.split("(").length) {
      raw = raw.slice(0, -1);
    }
    try {
      const url = new URL(/^www\./i.test(raw) ? `https://${raw}` : raw);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      )
        return [];
      const hostname = url.hostname.replace(/^www\./, "");
      const lastSegment = url.pathname.split("/").filter(Boolean).at(-1);
      let label = lastSegment?.replace(/[-_]+/g, " ") || hostname;
      try {
        label = decodeURIComponent(label);
      } catch {
        /* Use the literal path. */
      }
      return [
        { text: raw, href: url.href, hostname, label, index: match.index },
      ];
    } catch {
      return [];
    }
  });
}

function PostLink({ link, preview }: { link: LinkPart; preview?: boolean }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={preview ? styles.preview : styles.link}
    >
      {preview ? (
        <>
          <span>
            <strong>{link.label}</strong>
            {link.label !== link.hostname && <small>{link.hostname}</small>}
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
  const links = findLinks(text);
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
    (line) => findLinks(line.trim())[0]?.text === line.trim(),
  );
  const featured =
    standalone < 0 ? undefined : findLinks(lines[standalone].trim())[0];
  return (
    /* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Let keyboard readers scroll a long post. */
    <section
      className={styles.card}
      data-text-poster
      data-embedded={embedded || undefined}
      data-scroll-within-post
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
