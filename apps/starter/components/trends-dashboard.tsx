"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowUpRight,
  FileCheck2,
  GitMerge,
  GitPullRequest,
  Users,
} from "lucide-react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import { ErrorState } from "./assistant-elements/error-state";
import { useTrendsLive } from "@/lib/use-source-live";
import styles from "./trends-dashboard.module.css";

type Trends = FunctionReturnType<typeof api.postTrends.read>;

type TrendGroupItem = {
  name: string;
  posts: number;
  activity: number;
  proposals?: number;
  prsOpen?: number;
  prsMerged?: number;
  buildActivity?: number;
  saves?: number;
  limited: boolean;
};

type TrendPostItem = {
  id: string;
  title: string;
  creator: string | null;
  saves: number;
  windowSaves: number;
  proposals?: number;
  windowProposals?: number;
  readyPlans?: number;
  prsOpen?: number;
  prsMerged?: number;
  buildActivity?: number;
  limited: boolean;
};

export function TrendsDashboard({
  organizationId,
  call,
  demo = false,
}: {
  organizationId: string;
  call: (operation: string, args: unknown) => Promise<any>;
  demo?: boolean;
}) {
  const [days, setDays] = useState<7 | 30>(7);
  const [dayUTC, setDayUTC] = useState(
    () => Math.floor(Date.now() / 86400000) * 86400000,
  );
  const [revision, setRevision] = useState(0);
  const scope = `${organizationId}:${days}:${dayUTC}:${revision}`;
  const liveScope = useRef<string | null>(null);
  useEffect(() => {
    if (demo) return;
    const update = () =>
      setDayUTC(Math.floor(Date.now() / 86400000) * 86400000);
    const timer = setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [demo]);
  const [snapshot, setSnapshot] = useState<{
    scope: string;
    data: Trends | null;
    failed: boolean;
  } | null>(null);
  const data: Trends | null = demo
    ? {
        enabled: true,
        windowEnd: 0,
        dayUTC: 0,
        windowStart: 0,
        windowDays: days,
        scope: "recent_requested_workspace_posts",
        sample: {
          posts: 0,
          maximumPosts: 12,
          moreAvailable: false,
          maximumWindowRowsPerPostAndSignal: 100,
        },
        totals: {
          windowLikes: 0,
          windowSaves: 0,
          proposals: 0,
          windowProposals: 0,
          readyPlans: 0,
          prsOpen: 0,
          prsMerged: 0,
          windowPrs: 0,
          limited: false,
        },
        posts: [],
        creators: [],
        categories: [],
        interpretation:
          "Synthetic empty-state preview. No measured activity is shown.",
        creditsSpent: 0,
        analysisStarted: false,
      }
    : snapshot?.scope === scope
      ? snapshot.data
      : null;
  const error = snapshot?.scope === scope && snapshot.failed;
  const receive = (value: Trends | null) => {
    setSnapshot({ scope, data: value ?? null, failed: !value });
  };
  useTrendsLive(organizationId, days, dayUTC, !demo, (value) => {
    // A live denial is authoritative too. An older HTTP read must not restore it.
    liveScope.current = scope;
    receive(value);
  });
  const load = useEffectEvent(async (active: () => boolean) => {
    if (demo) return;
    try {
      const value = await call("postTrends", {
        organizationId,
        windowDays: days,
        dayUTC,
      });
      if (active() && liveScope.current !== scope) receive(value);
    } catch {
      if (active() && liveScope.current !== scope) receive(null);
    }
  });
  useEffect(() => {
    let active = true;
    // oxlint-disable-next-line react/set-state-in-effect -- Synchronize a scoped external read, including a rejected session; loading is derived from the scope key.
    void load(() => active);
    return () => {
      active = false;
    };
  }, [organizationId, days, dayUTC, revision, demo]);
  if (error)
    return (
      <ErrorState
        title="Save activity unavailable"
        detail="Check your current workspace access."
        onRetry={() => setRevision((n) => n + 1)}
      />
    );
  const count = (n: number, limited = false) =>
    `${n.toLocaleString()}${limited ? "+" : ""}`;

  const totalProposals = data?.totals?.proposals ?? 0;
  const windowProposals = data?.totals?.windowProposals ?? 0;
  const totalPrsOpen = data?.totals?.prsOpen ?? 0;
  const totalPrsMerged = data?.totals?.prsMerged ?? 0;
  const windowSaves = data?.totals?.windowSaves ?? 0;
  const postsList: TrendPostItem[] = (data?.posts ?? []) as TrendPostItem[];
  const creatorItems: TrendGroupItem[] = (data?.creators ?? []) as TrendGroupItem[];
  const categoryItems: TrendGroupItem[] = (data?.categories ?? []) as TrendGroupItem[];

  function groupScore(item: TrendGroupItem) {
    return item.buildActivity && item.buildActivity > 0
      ? item.buildActivity
      : item.saves && item.saves > 0
        ? item.saves
        : item.posts;
  }

  function groupPrimaryStat(item: TrendGroupItem) {
    const prs = (item.prsOpen ?? 0) + (item.prsMerged ?? 0);
    if (prs > 0) return `${prs} ${prs === 1 ? "PR" : "PRs"}`;
    if ((item.proposals ?? 0) > 0) {
      const n = item.proposals ?? 0;
      return `${n} ${n === 1 ? "proposal" : "proposals"}`;
    }
    return `${item.posts} ${item.posts === 1 ? "post" : "posts"}`;
  }

  function groupDetail(item: TrendGroupItem) {
    const parts = [
      `${item.posts} sampled ${item.posts === 1 ? "post" : "posts"}`,
    ];
    if ((item.proposals ?? 0) > 0) {
      const n = item.proposals ?? 0;
      parts.push(`${n} ${n === 1 ? "proposal" : "proposals"}`);
    }
    if ((item.prsMerged ?? 0) > 0) {
      parts.push(`${item.prsMerged} shipped`);
    } else if ((item.prsOpen ?? 0) > 0) {
      parts.push(`${item.prsOpen} PR open`);
    }
    if ((item.saves ?? 0) > 1) {
      parts.push(`${count(item.saves ?? 0, item.limited)} requests`);
    }
    return parts.join(" · ");
  }

  function groups(title: string, items: TrendGroupItem[]) {
    const max = Math.max(1, ...items.map(groupScore));
    return (
      <section className={styles.group}>
        <h2>{title}</h2>
        {!items.length ? (
          <p className={styles.muted}>More activity needed</p>
        ) : (
          items.map((item) => {
            const score = groupScore(item);
            return (
              <div className={styles.groupRow} key={item.name}>
                <div>
                  <span>{item.name.replaceAll("_", " ")}</span>
                  <strong>{groupPrimaryStat(item)}</strong>
                </div>
                <div className={styles.bar} aria-hidden="true">
                  <span style={{ width: `${(100 * score) / max}%` }} />
                </div>
                <small>{groupDetail(item)}</small>
              </div>
            );
          })
        )}
      </section>
    );
  }

  return (
    <section className={styles.dashboard} aria-label="Build activity on sampled posts">
      <div className={styles.heading}>
        <div>
          <h2>Build activity</h2>
          {data && !demo && data.windowEnd > data.windowStart && (
            <p className={styles.window}>
              {data.sample.posts} recent {data.sample.posts === 1 ? "post" : "posts"} ·{" "}
              {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })
                .formatRange(new Date(data.windowStart), new Date(data.windowEnd - 1))} UTC
            </p>
          )}
        </div>
        <label>
          <span className="sr-only">Activity window</span>
          <select
            aria-label="Activity window"
            value={days}
            onChange={(event) => setDays(Number(event.target.value) as 7 | 30)}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </label>
      </div>
      {!data ? (
        <output className={styles.loading}>Loading activity…</output>
      ) : !data.enabled || !data.sample.posts ? (
        <p className={styles.empty}>
          {data.enabled ? "There are no readable posts in this sample yet." : "Activity tracking is unavailable in this workspace."}
        </p>
      ) : (
        <>
          <div className={styles.metrics}>
            <div className={styles.metricCard}>
              <FileCheck2 size={18} aria-hidden="true" />
              <strong>{count(totalProposals, data.totals.limited)}</strong>
              <span>
                Proposals{windowProposals > 0 ? ` · ${windowProposals} in window` : ""}
              </span>
            </div>
            <div className={styles.metricCard}>
              <GitPullRequest size={18} aria-hidden="true" />
              <strong>{count(totalPrsOpen)}</strong>
              <span>PRs open</span>
            </div>
            <div className={styles.metricCard} data-accent={totalPrsMerged > 0 ? "positive" : undefined}>
              <GitMerge size={18} aria-hidden="true" />
              <strong>{count(totalPrsMerged)}</strong>
              <span>PRs shipped</span>
            </div>
            <div className={styles.metricCard}>
              <Users size={18} aria-hidden="true" />
              <strong>{count(windowSaves, data.totals.limited)}</strong>
              <span>Requests in window</span>
            </div>
          </div>
          {totalProposals + totalPrsOpen + totalPrsMerged === 0 && (
            <p className={styles.empty}>
              No proposals or PRs yet on these sampled posts. Open a post to start a plan.
            </p>
          )}
          {!!postsList.length && (
            <section className={styles.posts} aria-label="Posts by build activity">
              <h2>Posts by build activity</h2>
              <div className={styles.postList}>
                {postsList.map((post) => {
                  const proposals = post.proposals ?? 0;
                  const readyPlans = post.readyPlans ?? 0;
                  const prsOpen = post.prsOpen ?? 0;
                  const prsMerged = post.prsMerged ?? 0;
                  return (
                    <a
                      key={post.id}
                      href={`/app/${organizationId}/posts/${post.id}`}
                    >
                      <div className={styles.postCopy}>
                        <strong>{post.title}</strong>
                        {post.creator && <small>{post.creator}</small>}
                      </div>
                      <span className={styles.postSignals}>
                        {prsMerged > 0 && (
                          <span className={styles.signalMerged}>
                            <GitMerge size={13} aria-hidden="true" />
                            {prsMerged} shipped
                          </span>
                        )}
                        {prsOpen > 0 && (
                          <span className={styles.signalOpen}>
                            <GitPullRequest size={13} aria-hidden="true" />
                            {prsOpen} PR open
                          </span>
                        )}
                        {proposals > 0 ? (
                          <span className={styles.signalProposal}>
                            {proposals} {proposals === 1 ? "proposal" : "proposals"}
                            {readyPlans > 0 && prsOpen === 0 && prsMerged === 0
                              ? ` · ${readyPlans} ready`
                              : ""}
                          </span>
                        ) : (
                          <span className={styles.signalIdle}>No proposals yet</span>
                        )}
                        {post.saves > 1 && (
                          <span
                            className={styles.signalDemand}
                            aria-label={`Saved by ${count(post.saves, post.limited)} people`}
                          >
                            <Users size={13} aria-hidden="true" />
                            {count(post.saves, post.limited)}
                          </span>
                        )}
                        <ArrowUpRight size={16} className={styles.rowArrow} aria-hidden="true" />
                      </span>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
          <div className={styles.groups}>
            {groups("Creators", creatorItems)}
            {groups("Topics", categoryItems)}
          </div>
          <details className={styles.method}>
            <summary>About these numbers</summary>
            <p>{data.interpretation}</p>
            <p>
              Proposals and PRs reflect active (non-rejected) plans and linked GitHub
              pull requests in this workspace for the sampled posts. Requests count
              distinct people who submitted the same link to VibeScroll (including
              cached results); each person counts once per post.
            </p>
            <p>
              Up to {data.sample.maximumPosts} recent posts; {data.sample.posts}{" "}
              readable now
              {data.sample.moreAvailable
                ? ", more posts are outside this sample"
                : ""}
              . Totals are from this sample, not your whole library. No model or
              credits are used for this view.
            </p>
          </details>
        </>
      )}
    </section>
  );
}
