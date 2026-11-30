import { addDays, startOfWeek, today as todayIso } from "@/lib/dates";
import { isFocus } from "./blocks";
import { doneOn } from "./queries";
import type { Project, Workspace } from "./types";

/** Days with finished focus time or a shipped task, each mapped to its minutes of focus and number of tasks shipped. */
export function activityByDay(ws: Workspace) {
  const days = new Map<string, { minutes: number; shipped: number }>();
  const at = (date: string) => days.get(date) ?? days.set(date, { minutes: 0, shipped: 0 }).get(date)!;
  ws.blocks.forEach((b) => b.status === "done" && isFocus(b) && (at(b.date).minutes += b.dur_min));
  ws.tasks.forEach((t) => t.done_at && (at(doneOn(t)!).shipped += 1));
  return days;
}

/** Days in a row, up to today, with finished focus time or a shipped task. Today doesn't break the streak until it's over. */
export function streak(ws: Workspace, today = todayIso()) {
  const active = activityByDay(ws);
  let day = active.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (active.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/** Weeks of days with an activity level from 0 to 4, or -1 for days still to come. */
export function heatmap(ws: Workspace, weeks: number, startsOn = 1, today = todayIso()) {
  const active = activityByDay(ws);
  const first = addDays(startOfWeek(today, startsOn), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(first, w * 7 + d);
      const { minutes, shipped } = active.get(date) ?? { minutes: 0, shipped: 0 };
      const score = minutes / 60 + shipped;
      const level = date > today ? -1 : score === 0 ? 0 : score < 2 ? 1 : score < 4 ? 2 : score < 6 ? 3 : 4;
      return { date, minutes, shipped, level };
    }),
  );
}

export function averageProgress(projects: Project[]) {
  const active = projects.filter((p) => p.status === "active");
  return active.length ? active.reduce((sum, p) => sum + p.progress, 0) / active.length : 0;
}
