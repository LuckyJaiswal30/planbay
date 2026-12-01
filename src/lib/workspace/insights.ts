import { addDays, today as todayIso } from "@/lib/dates";
import { doneOn } from "./queries";
import type { Task, Workspace } from "./types";

export const CALIBRATION_WEEKS = 12;
const MIN_SAMPLES = 3;

export type EstimateSample = { task: Task; estimate: number; actual: number; ratio: number };

/** Minutes of finished blocks linked to a task. */
export const loggedMinutes = (ws: Workspace, taskId: string) => ws.blocks.filter((b) => b.task_id === taskId && b.status === "done").reduce((sum, b) => sum + b.dur_min, 0);

const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Compares each task finished in the last 12 weeks with its estimate and the time logged on it. The
 * factor is the median of actual over estimate, so one runaway task can't skew it, and it stays null
 * until three tasks give something to learn from.
 */
export function calibration(ws: Workspace, today = todayIso(), weeks = CALIBRATION_WEEKS) {
  const since = addDays(today, -7 * weeks);
  const logged = new Map<string, number>();
  ws.blocks.forEach((b) => b.status === "done" && b.task_id && logged.set(b.task_id, (logged.get(b.task_id) ?? 0) + b.dur_min));
  const samples: EstimateSample[] = ws.tasks
    .filter((t) => t.status === "done" && t.done_at && doneOn(t)! >= since && t.estimate_min && logged.get(t.id))
    .map((t) => ({ task: t, estimate: t.estimate_min!, actual: logged.get(t.id)!, ratio: logged.get(t.id)! / t.estimate_min! }));
  if (samples.length < MIN_SAMPLES) return { factor: null, samples, close: 0 };
  return {
    factor: Math.round(median(samples.map((s) => s.ratio)) * 10) / 10,
    samples,
    close: samples.filter((s) => s.ratio >= 0.8 && s.ratio <= 1.25).length / samples.length,
  };
}

/** An estimate scaled by the factor (kept between 0.5× and 3×) and rounded to a quarter hour. */
export const adjusted = (estimate: number, factor: number | null) => Math.max(15, Math.round((estimate * (factor ? Math.min(3, Math.max(0.5, factor)) : 1)) / 15) * 15);

/** How long a new block for a task should be: the realistic estimate minus what's already logged, between 30 minutes and 4 hours. */
export function planLength(ws: Workspace, task: Task, factor: number | null) {
  if (!task.estimate_min) return 60;
  const left = adjusted(task.estimate_min, factor) - loggedMinutes(ws, task.id);
  return Math.min(240, Math.max(30, Math.round(left / 15) * 15));
}

export function describeFactor(factor: number) {
  if (factor >= 0.9 && factor <= 1.1) return "Your estimates are about right";
  return factor > 1 ? `You usually take ${factor}× your estimate` : `You usually finish in ${Math.round(factor * 100)}% of your estimate`;
}
