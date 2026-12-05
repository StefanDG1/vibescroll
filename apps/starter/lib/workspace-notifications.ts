export type WorkspaceNotification = {
  _id?: string;
  id?: string;
  key?: string;
  message?: string;
  read?: boolean;
  createdAt?: number;
  routine?: boolean;
};

export const notificationBatchMs = 30_000;

export function isRoutinePostUpdate(notification: WorkspaceNotification) {
  return notification.routine ?? (
    (notification.key?.startsWith("source:") &&
      notification.message === "A source summary is ready.") ||
    (notification.key?.startsWith("assistant:") &&
      notification.message?.startsWith("Source insights are ready."))
  );
}

export function newWorkspaceNotifications(
  notifications: readonly WorkspaceNotification[],
  since: number,
  now: number,
) {
  return notifications.filter((notification) => {
    const time = notification.createdAt;
    return (
      !notification.read &&
      typeof time === "number" &&
      time > since &&
      time > now - 60_000 &&
      time <= now &&
      Boolean(notification.key || notification._id || notification.id)
    );
  });
}

export function desktopNotificationText(notifications: readonly WorkspaceNotification[]) {
  const distinct = new Map(
    notifications.map((notification) => [
      notification.key || notification._id || notification.id,
      notification,
    ]),
  );
  const batch = [...distinct.values()];
  if (!batch.length) return;
  if (batch.every(isRoutinePostUpdate)) {
    return batch.length > 1 ? `${batch.length} posts analyzed` : undefined;
  }
  return batch.length > 1 ? `${batch.length} new workspace updates` : "New workspace update";
}
