import { describe, expect, it } from "vitest";
import { reminders } from "./reminders";
import type { Workspace } from "./types";

const ws = {
  projects: [],
  tasks: [
    { id: "late", title: "Late one", status: "todo", due: "2026-11-30", number: 1, project_id: null },
    { id: "done", title: "Done one", status: "done", due: "2026-11-30", number: 2, project_id: null },
    { id: "today", title: "Today one", status: "doing", due: "2026-12-01", number: 3, project_id: null },
  ],
  events: [{ id: "e", title: "Standup", date: "2026-12-01" }],
  people: [{ id: "p", name: "Sam", company: "", role: "", next_follow_up: "2026-11-01" }],
  activity: [{ id: "a", text: "Shipped", href: null, read: true, created_at: "2026-12-01T09:00:00Z" }],
} as unknown as Workspace;

describe("reminders", () => {
  it("lists late and due tasks, events, follow-ups and activity", () => {
    const list = reminders(ws, new Set(), "2026-12-01");
    expect(list.map((r) => r.kind)).toEqual(["late", "today", "event", "person", "activity"]);
    expect(list.at(-1)).toMatchObject({ unread: false, href: "/" });
  });

  it("marks dismissed reminders as read for the day only", () => {
    const list = reminders(ws, new Set(["task:late:2026-12-01"]), "2026-12-01");
    expect(list[0].unread).toBe(false);
    expect(reminders(ws, new Set(["task:late:2026-12-01"]), "2026-12-02")[0].unread).toBe(true);
  });
});
