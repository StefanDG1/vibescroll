"use client";
import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ArrowUpRight, ChevronDown, FileText } from "lucide-react";
import type { FeedInsight } from "../lib/home-feed";
import styles from "./post-insight-strip.module.css";

const desktopQuery = "(min-width: 1040px)";
function subscribeDesktop(notify: () => void) {
  const query = window.matchMedia(desktopQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

export function PostInsightStrip({
  insights,
  selected,
  onSelect,
  renderFrame,
  evidence,
  children,
  desktopList = false,
}: {
  insights: FeedInsight[];
  selected?: string;
  onSelect: (id: string) => void;
  renderFrame: (id: string) => ReactNode;
  evidence: (insight: FeedInsight) => ReactNode;
  children?: ReactNode;
  desktopList?: boolean;
}) {
  const id = useId();
  const wide = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  const vertical = desktopList && wide;
  const active = insights.find((insight) => insight.id === selected);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const [lastOpenedId, setLastOpenedId] = useState(active?.id);
  if (active && active.id !== lastOpenedId) setLastOpenedId(active.id);
  // Keep the last body for its exit transition. Only the open body is interactive.
  const displayed = active ?? insights.find((insight) => insight.id === lastOpenedId);
  return (
    <div className={styles.strip} data-vertical={vertical}>
      <div
        className={styles.rail}
        role="toolbar"
        aria-label="Post insights"
        aria-orientation={vertical ? "vertical" : "horizontal"}
      >
        {insights.map((insight, index) => (
          <div className={styles.item} key={insight.id ?? index}>
            <button
              type="button"
              ref={(element) => {
                cards.current[index] = element;
              }}
              className={styles.card}
              data-insight-id={insight.id}
              aria-expanded={active?.id === insight.id}
              aria-controls={id}
              tabIndex={index === Math.min(focusIndex, insights.length - 1) ? 0 : -1}
              onFocus={() => setFocusIndex(index)}
              onKeyDown={(event) => {
                const last = insights.length - 1;
                const destination = {
                  [vertical ? "ArrowUp" : "ArrowLeft"]: Math.max(0, index - 1),
                  [vertical ? "ArrowDown" : "ArrowRight"]: Math.min(
                    last,
                    index + 1,
                  ),
                  Home: 0,
                  End: last,
                }[event.key];
                if (destination === undefined) return;
                event.preventDefault();
                cards.current[destination]?.focus();
              }}
              onClick={() => onSelect(insight.id)}
            >
              <span className={styles.image}>
                {insight.frame ? (
                  renderFrame(insight.frame.id)
                ) : (
                  <span className={styles.fallback}>
                    <FileText size={22} aria-hidden="true" />
                    {insight.hasTranscript
                      ? "Transcript excerpt"
                      : "Text insight"}
                  </span>
                )}
                {insight.frame?.timeMs != null && (
                  <small>
                    {Math.floor(insight.frame.timeMs / 60000)}:
                    {String(
                      Math.floor(insight.frame.timeMs / 1000) % 60,
                    ).padStart(2, "0")}
                  </small>
                )}
              </span>
              <span className={styles.title}>
                {insight.title ?? insight.claim}
              </span>
              <ChevronDown
                className={styles.disclosure}
                size={15}
                aria-hidden="true"
              />
            </button>
          </div>
        ))}
      </div>
      <div className={styles.preview} data-open={!!active}>
        <section
          id={id}
          aria-label={active?.title ?? "Insight details"}
          aria-hidden={!active}
          inert={!active}
          className={styles.detail}
        >
          {displayed && (
            <div key={displayed.id} className={styles.detailScroll}>
              {displayed.title && displayed.title !== displayed.claim && (
                <h3>{displayed.title}</h3>
              )}
              <p>{displayed.claim}</p>
              {evidence(displayed)}
              {!!displayed.resources?.length && (
                <div className={styles.resources}>
                  <strong>Resources</strong>
                  {displayed.resources.map((resource) => (
                    <a
                      key={resource.url}
                      href={resource.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {resource.name}
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
              {children}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
