"use client";
import { useId, type ReactNode } from "react";
import { Heart, MoreVertical, Users } from "lucide-react";
import styles from "./post-engagement.module.css";

/** Distinct people submitting a link, including cache hits, not outbound shares. */
export function PostEngagement({
  likes,
  requests,
  liked = false,
  onLike,
  onSettings,
  notice = "",
  action,
  animation = 0,
  hideUnavailable = false,
}: {
  likes?: number;
  requests?: number;
  liked?: boolean;
  onLike?: () => void;
  onSettings?: () => void;
  notice?: string;
  action?: ReactNode;
  animation?: number;
  hideUnavailable?: boolean;
}) {
  const likeCountId = useId();
  return (
    <>
      <div className={styles.row} data-slot="post-engagement">
        <span
          className={styles.reaction}
          title={onLike ? "Like this post" : "Likes unavailable"}
        >
          <button
            type="button"
            aria-label="Like post"
            aria-describedby={likeCountId}
            aria-pressed={liked}
            disabled={!onLike}
            onClick={onLike}
          >
            <Heart
              key={animation}
              size={25}
              fill={liked ? "currentColor" : "none"}
              className={liked ? styles.liked : undefined}
              data-like-animation={animation > 0 && liked || undefined}
              aria-hidden="true"
            />
          </button>
          <span aria-hidden="true">{likes ?? (hideUnavailable ? null : "—")}</span>
          <span id={likeCountId} hidden>
            {likes === undefined ? "Like total unavailable" : likes === 1 ? "1 like" : `${likes} likes`}
          </span>
        </span>
        {(!hideUnavailable || requests !== undefined) && <>
          <span className={styles.separator} aria-hidden="true" />
          <span className={styles.requests}>
          <Users size={24} aria-hidden="true" />
          <span className="sr-only">
            {requests === undefined
              ? "Post request count unavailable"
              : requests === 1
                ? "1 person has requested this post"
                : requests + " people have requested this post"}
          </span>
          <span aria-hidden="true">{requests ?? "—"}</span>
          </span>
        </>}
        {action}
        {onSettings && (
          <button
            type="button"
            onClick={onSettings}
            className={styles.more}
            aria-label="Post settings"
          >
            <MoreVertical size={22} aria-hidden="true" />
          </button>
        )}
      </div>
      {notice && (
        <p role="alert" className={styles.notice}>
          {notice}
        </p>
      )}
    </>
  );
}
