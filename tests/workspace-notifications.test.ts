import { expect, it } from "vitest";
import {
  desktopNotificationText,
  newWorkspaceNotifications,
} from "../apps/starter/lib/workspace-notifications";

const openedAt = 120_000;
const now = 123_000;
const post = (key: string, createdAt = 121_000) => ({
  key: `source:${key}:0`,
  message: "A source summary is ready.",
  read: false,
  createdAt,
});

it("keeps a late historical inbox load silent even when older notifications are unread", () => {
  const history = Array.from({ length: 30 }, (_, index) => post(String(index), openedAt - index));
  expect(newWorkspaceNotifications(history, openedAt, now)).toEqual([]);
  expect(newWorkspaceNotifications([post("new"), { ...post("read"), read: true }], openedAt, now)).toEqual([post("new")]);
});

it("summarizes distinct post completions and keeps one routine completion in Save activity", () => {
  const laterGeneration = { ...post("same"), key: "source:same:1" };
  expect(desktopNotificationText([post("same"), post("same"), laterGeneration])).toBeUndefined();
  expect(desktopNotificationText([post("one"), post("two"), post("one")])).toBe("2 posts analyzed");
  expect(desktopNotificationText([{ ...post("one"), message: "A source needs attention." }])).toBe("New workspace update");
});
