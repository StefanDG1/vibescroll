"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  desktopNotificationText,
  newWorkspaceNotifications,
  notificationBatchMs,
  workspaceNotificationKey,
  type WorkspaceNotification,
} from "../lib/workspace-notifications";

export function useWorkspaceNotificationAlerts(scope: string | undefined) {
  const since = useRef(Number.POSITIVE_INFINITY);
  const pending = useRef(new Map<string, WorkspaceNotification>());
  const timer = useRef<number | undefined>(undefined);
  const cancelled = useRef(0);

  const clearAlerts = useCallback(() => {
    cancelled.current++;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    pending.current.clear();
  }, []);

  useEffect(() => {
    since.current = Date.now();
    return clearAlerts;
  }, [scope, clearAlerts]);

  const notify = useCallback((notifications: WorkspaceNotification[]) => {
    if (!scope || typeof Notification !== "function" || Notification.permission !== "granted" || !navigator.locks) return;
    for (const notification of newWorkspaceNotifications(notifications, since.current, Date.now())) {
      const key = workspaceNotificationKey(notification);
      if (key) pending.current.set(key, notification);
    }
    if (!pending.current.size || timer.current !== undefined) return;

    const generation = cancelled.current;
    const storageKey = `vibescroll:desktop-updates:${scope}`;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      const batch = [...pending.current.entries()];
      pending.current.clear();
      since.current = Math.max(since.current, ...batch.map(([, item]) => item.createdAt ?? 0));
      void navigator.locks.request(storageKey, () => {
        if (generation !== cancelled.current || Notification.permission !== "granted") return;
        const now = Date.now();
        const raw = localStorage.getItem(storageKey);
        const journal = raw && raw.length < 48_000 ? JSON.parse(raw) as Record<string, number> : {};
        const recent = new Map(Object.entries(journal).filter(([, time]) => now - time < 120_000));
        const unseen = batch.filter(([key]) => !recent.has(key));
        for (const [key] of unseen) recent.set(key, now);
        localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries([...recent].slice(-120))));
        const title = desktopNotificationText(unseen.map(([, item]) => item));
        if (title) new Notification(title, {
          body: "Open VibeScroll to see the updates.",
          tag: storageKey,
          icon: "/brand/icon-192.png",
          badge: "/brand/notification-badge.png",
        });
      }).catch(() => {
        // The workspace inbox remains available when this device cannot coordinate alerts.
      });
    }, notificationBatchMs);
  }, [scope]);

  return { notify, clearAlerts };
}
