import { today as todayIso } from "@/lib/dates";
import { taskKey } from "./queries";
import { reviewDue, reviewTitle } from "./review";
import type { Workspace } from "./types";

export type Reminder = {
  id: string;
  kind: "late" | "today" | "event" | "person" | "review" | "activity";
  text: string;
  detail: string;
  href: string;
  at?: string;
  unread: boolean;
};

/**
 * What the bell shows: late and due tasks, today's events, people to follow up with, and the latest
 * activity. Reminder ids include today's date, so dismissing one only hides it until tomorrow.
 */
export function reminders(ws: Workspace, dismissed: Set<string>, today = todayIso()): Reminder[] {
  const out: Reminder[] = [];
  const add = (r: Omit<Reminder, "unread">) => out.push({ ...r, unread: !dismissed.has(r.id) });

  ws.tasks
    .filter((t) => t.status !== "done" && t.due && t.due <= today)
    .sort((a, b) => a.due!.localeCompare(b.due!))
    .forEach((t) => {
      const late = t.due! < today;
      add({
        id: `task:${t.id}:${today}`,
        kind: late ? "late" : "today",
        text: `${late ? "Late" : "Due today"}: ${t.title}`,
        detail: taskKey(t, ws.projects),
        href: `/tasks?open=${t.id}`,
      });
    });
  ws.events
    .filter((e) => e.date === today)
    .forEach((e) => add({ id: `event:${e.id}:${today}`, kind: "event", text: e.title, detail: "On the calendar today", href: `/calendar?day=${today}` }));
  ws.people
    .filter((p) => p.next_follow_up && p.next_follow_up <= today)
    .forEach((p) =>
      add({ id: `person:${p.id}:${today}`, kind: "person", text: `Follow up with ${p.name}`, detail: p.company || p.role || "People", href: `/people?open=${p.id}` }),
    );
  const week = ws.profile?.review_reminder ? reviewDue(ws) : null;
  if (week)
    add({
      id: `review:${week}:${today}`,
      kind: "review",
      text: "Your weekly review is ready to write",
      detail: reviewTitle(week).replace("Review: ", ""),
      href: "/reports?review=1",
    });
  ws.activity.slice(0, 12).forEach((a) => out.push({ id: `activity:${a.id}`, kind: "activity", text: a.text, detail: "", href: a.href ?? "/", at: a.created_at, unread: !a.read }));
  return out;
}
