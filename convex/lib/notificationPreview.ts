import type { Doc } from "../_generated/dataModel";

export function notificationPreview({ _id, read, createdAt, key, message }: Doc<"notifications">) {
  const routine =
    (key.startsWith("source:") && message === "A source summary is ready.") ||
    (key.startsWith("assistant:") && message.startsWith("Source insights are ready."));
  return {
    _id,
    read,
    createdAt,
    routine,
    ...(routine && /^source:[a-z0-9]{32}:\d+$/.test(key) ? { key } : {}),
  };
}
