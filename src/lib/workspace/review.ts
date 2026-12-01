import { addDays, daysBetween, formatDate, formatDuration, startOfWeek, toIso } from "@/lib/dates";
import { isFocus } from "./blocks";
import { calibration, describeFactor } from "./insights";
import { byId, doneOn, taskKey } from "./queries";
import type { Task, Workspace } from "./types";

export const REVIEW_TAG = "weekly-review";

/** The week a review is about: this week from its third day on, otherwise the week that just ended. */
export function reviewWeek(today: string, startsOn: number) {
  const start = startOfWeek(today, startsOn);
  return daysBetween(start, today) < 2 ? addDays(start, -7) : start;
}

export const reviewTitle = (start: string) => `Review: week of ${formatDate(start, { day: "numeric", month: "short", year: "numeric" })}`;

/** The week to review when a reminder is due (from the fifth day at 14:00 until the review is written), or null. */
export function reviewDue(ws: Workspace, now = new Date()) {
  const today = toIso(now);
  const dayInWeek = daysBetween(startOfWeek(today, ws.profile.week_start), today);
  const due = dayInWeek >= 5 || dayInWeek < 1 || (dayInWeek === 4 && now.getHours() >= 14);
  const week = reviewWeek(today, ws.profile.week_start);
  const written = ws.notes.some((n) => n.tags.includes(REVIEW_TAG) && n.title === reviewTitle(week));
  return due && !written ? week : null;
}

const hours = (minutes: number) => `${Math.round((minutes / 60) * 10) / 10}h`;

/**
 * Writes the weekly review as Markdown from the workspace alone: focus against the goal, what shipped
 * and whether it was on time, where the time went, estimates, interruptions, what's still open and
 * what's due next, then three questions to answer by hand.
 */
export function writeReview(ws: Workspace, start: string) {
  const days = new Set(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  const end = addDays(start, 6);
  const blocks = ws.blocks.filter((b) => days.has(b.date) && b.status !== "skipped");
  const minutes = (list: typeof blocks) => list.reduce((sum, b) => sum + b.dur_min, 0);
  const focusDone = minutes(blocks.filter((b) => isFocus(b) && b.status === "done"));
  const meetings = minutes(blocks.filter((b) => b.kind === "meeting"));
  const shipped = ws.tasks.filter((t) => t.done_at && days.has(doneOn(t)!));
  const withDue = shipped.filter((t) => t.due);
  const onTime = withDue.filter((t) => doneOn(t)! <= t.due!).length;
  const interruptions = ws.interruptions.filter((x) => days.has(toIso(new Date(x.at))));
  const stillOpen = ws.tasks.filter((t) => t.status !== "done" && t.due && t.due <= end);
  const dueNext = ws.tasks.filter((t) => t.status !== "done" && t.due && t.due > end && t.due <= addDays(end, 7)).sort((a, b) => a.due!.localeCompare(b.due!));
  const byProject = new Map<string, number>();
  blocks
    .filter((b) => b.status === "done" && isFocus(b))
    .forEach((b) => {
      const name = byId(ws.projects, b.project_id)?.name ?? "No project";
      byProject.set(name, (byProject.get(name) ?? 0) + b.dur_min);
    });
  const { factor, samples } = calibration(ws);
  const item = (t: Task, done: boolean) =>
    `- [${done ? "x" : " "}] \`${taskKey(t, ws.projects)}\` ${t.title}${done ? "" : `, due ${formatDate(t.due!, { weekday: "short", day: "numeric", month: "short" })}`}`;

  const lines = [
    "## Numbers",
    `- **Focus:** ${hours(focusDone)} of a ${ws.profile.focus_goal_hours}h goal, ${hours(minutes(blocks.filter(isFocus)))} planned`,
    `- **Shipped:** ${shipped.length} ${shipped.length === 1 ? "task" : "tasks"}${withDue.length ? `, ${onTime} of ${withDue.length} on time` : ""}`,
    `- **Meetings:** ${meetings ? formatDuration(meetings) : "none"}`,
    `- **Interruptions:** ${interruptions.length ? `${interruptions.length}, about ${formatDuration(interruptions.reduce((sum, x) => sum + x.minutes, 0))} of focus lost` : "none logged"}`,
    "",
    "## Shipped",
    ...(shipped.length ? shipped.map((t) => item(t, true)) : ["- Nothing moved to Done this week."]),
    "",
    "## Where the time went",
    ...(byProject.size ? [...byProject].sort((a, b) => b[1] - a[1]).map(([name, m]) => `- ${name}: ${formatDuration(m)}`) : ["- No focus blocks were marked done."]),
  ];
  if (factor !== null) lines.push("", "## Estimates", `- ${describeFactor(factor)} (from ${samples.length} finished tasks).`);
  if (stillOpen.length) lines.push("", "## Still open", ...stillOpen.map((t) => item(t, false)));
  if (dueNext.length) lines.push("", "## Due next week", ...dueNext.map((t) => item(t, false)));
  lines.push("", "## Looking back", "- What went well:", "- What got in the way:", "- One thing to change next week:");
  return { title: reviewTitle(start), body: lines.join("\n") };
}
