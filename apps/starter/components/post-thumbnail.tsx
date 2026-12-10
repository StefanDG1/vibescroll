"use client";
import { useState, type ReactNode } from "react";
import Image from "next/image";
import { FileText, Link2, Video } from "lucide-react";

export function PostThumbnail({
  candidates,
  kind,
  demo = false,
  priority = false,
  ambient = false,
  resolve,
  fallback,
  fallbackWhileLoading = true,
}: {
  candidates: string[];
  kind: string;
  demo?: boolean;
  priority?: boolean;
  ambient?: boolean;
  resolve?: (id: string) => string;
  fallback?: ReactNode;
  fallbackWhileLoading?: boolean;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const [loadedId, setLoadedId] = useState<string>();
  const frameId = candidates.find((id) => !failed.includes(id));
  const loaded = frameId !== undefined && loadedId === frameId;
  const Container = fallback ? "div" : "span";
  const src = frameId
    ? resolve
      ? resolve(frameId)
      : `/api/evidence/${encodeURIComponent(frameId)}?inline=true`
    : undefined;
  return (
    <Container
      className={ambient ? "source-thumb source-thumb-ambient" : "source-thumb"}
      aria-hidden={fallback ? undefined : true}
    >
      {ambient && !demo && frameId && src && (
        <Image
          className={loaded ? "source-ambient ready" : "source-ambient"}
          src={src}
          width={60}
          height={76}
          alt=""
          aria-hidden="true"
          unoptimized
          loading={priority ? "eager" : "lazy"}
        />
      )}
      {!demo && frameId && src && (
        <Image
          className={loaded ? "source-preview ready" : "source-preview"}
          src={src}
          width={60}
          height={76}
          alt=""
          unoptimized
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          onLoad={() => setLoadedId(frameId)}
          onError={() => setFailed((current) => [...current, frameId])}
        />
      )}
      {!loaded && (fallbackWhileLoading || !frameId || demo) &&
        (fallback ?? (kind === "text" ? (
          <FileText size={24} strokeWidth={1.5} />
        ) : kind === "upload" ? (
          <Video size={24} strokeWidth={1.5} />
        ) : (
          <Link2 size={24} strokeWidth={1.5} />
        )))}
    </Container>
  );
}
