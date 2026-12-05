"use client";

import { useEffect, useRef, useState } from "react";
import type { FeedEngagement } from "@/lib/home-feed";

export type ReactionUpdate = Pick<FeedEngagement, "scopeKey" | "liked" | "revision"> &
  Partial<Pick<FeedEngagement, "likes" | "shares">>;

export function usePostReaction({
  organizationId, sourceId, engagement, readOnly, call, onReaction, onLikeStarted,
}: {
  organizationId: string;
  sourceId: string;
  engagement?: FeedEngagement;
  readOnly: boolean;
  call: (operation: string, args: unknown) => Promise<any>;
  onReaction: (update: ReactionUpdate) => void;
  onLikeStarted?: () => void;
}) {
  const [pendingLike, setPendingLike] = useState<{ scopeKey: string; liked: boolean } | null>(null);
  const [likeError, setLikeError] = useState("");
  const [likeAnimation, setLikeAnimation] = useState(0);
  const likeQueue = useRef<{ scopeKey: string; desired: boolean } | null>(null);
  const latestEngagement = useRef(engagement);
  useEffect(() => {
    latestEngagement.current = engagement;
  }, [engagement]);
  const displayedLiked =
    pendingLike && engagement?.scopeKey === pendingLike.scopeKey
      ? pendingLike.liked
      : engagement?.liked;
  const displayedLikes = engagement
    ? Math.max(
        0,
        engagement.likes + Number(displayedLiked) - Number(engagement.liked),
      )
    : undefined;
  async function like(
    liked = !(likeQueue.current?.desired ?? engagement?.liked),
    previous = engagement,
  ) {
    if (!previous || readOnly) return;
    const scopeKey = previous.scopeKey;
    const inFlight = likeQueue.current;
    if (inFlight && inFlight.scopeKey !== scopeKey) return;
    const queue = inFlight ?? { scopeKey, desired: liked };
    queue.desired = liked;
    setLikeError("");
    if (liked) {
      setLikeAnimation((value) => value + 1);
      onLikeStarted?.();
    }
    setPendingLike({ scopeKey, liked });
    setLikeError("");
    if (inFlight) return;
    likeQueue.current = queue;
    let confirmed = previous;
    let recovered = false;
    try {
      while (confirmed.liked !== queue.desired) {
        const target = queue.desired;
        const args = {
          organizationId,
          sourceId: sourceId,
          liked: target,
          expectedRevision: confirmed.revision,
          key: crypto.randomUUID(),
        };
        try {
          const result: Pick<
            FeedEngagement,
            "scopeKey" | "liked" | "revision"
          > = await call("setPostLike", args).catch((failure) => {
            // A timeout leaves the write outcome unknown. Replay the same key
            // before sending an opposite intent against its revision.
            if (
              failure instanceof TypeError ||
              (failure instanceof Error && failure.name === "TimeoutError")
            )
              return call("setPostLike", args);
            throw failure;
          });
          if (
            result.scopeKey !== scopeKey ||
            result.revision <= confirmed.revision
          )
            throw new Error("The reaction revision changed.");
          onReaction(result);
          const observed = latestEngagement.current;
          confirmed =
            observed?.scopeKey === scopeKey &&
            observed.revision > result.revision
              ? observed
              : { ...confirmed, ...result };
        } catch (failure) {
          const stale =
            failure instanceof Error &&
            "code" in failure &&
            failure.code === "APPROVAL_STALE";
          if (!stale && queue.desired === target) {
            if (failure instanceof Error && !("outcome" in failure)) {
              void call("postEngagementRead", {
                organizationId,
                sourceIds: [sourceId],
              })
                .then(
                  (items: (FeedEngagement & { sourceId: string })[] | null) => {
                    const current = items?.find(
                      (item) => item.sourceId === sourceId,
                    );
                    if (current?.scopeKey === scopeKey) onReaction(current);
                  },
                )
                .catch(() => {});
            }
            throw failure;
          }
          const items: (FeedEngagement & { sourceId: string })[] | undefined =
            await call("postEngagementRead", {
              organizationId,
              sourceIds: [sourceId],
            }).catch(() => undefined);
          const current = items?.find((item) => item.sourceId === sourceId);
          if (!current || current.scopeKey !== scopeKey) throw failure;
          onReaction(current);
          confirmed = current;
          if (current.liked === queue.desired) break;
          if (recovered) throw failure;
          recovered = true;
        }
      }
      return confirmed;
    } catch {
      setLikeError("Could not save your reaction. Try again.");
    } finally {
      likeQueue.current = null;
      setPendingLike(null);
    }
  }
  return { displayedLiked, displayedLikes, like, likeError, likeAnimation };
}
