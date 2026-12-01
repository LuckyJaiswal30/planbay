import { daysBetween, toIso, today } from "@/lib/dates";
import type { Project, Task, Workspace } from "./types";

export const byId = <T extends { id: string }>(rows: T[], id: string | null | undefined) => (id ? rows.find((r) => r.id === id) : undefined);

/** A task's short key, like GATE-12, from its project's key and its number. */
export const taskKey = (task: Pick<Task, "project_id" | "number">, projects: Project[]) => `${byId(projects, task.project_id)?.key ?? "TASK"}-${task.number}`;

export const nextTaskNumber = (tasks: Task[]) => Math.max(0, ...tasks.map((t) => t.number)) + 1;

export const isOverdue = (task: Task, date = today()) => task.status !== "done" && !!task.due && task.due < date;

export const doneOn = (task: Task) => (task.done_at ? toIso(new Date(task.done_at)) : null);

export const finishedLongAgo = (task: Task, days = 14) => !!task.done_at && daysBetween(doneOn(task)!, today()) > days;

export const openTasks = (ws: Workspace) => ws.tasks.filter((t) => t.status !== "done");

export function newTask(ws: Workspace, fields: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    project_id: null,
    number: nextTaskNumber(ws.tasks),
    title: "",
    notes: "",
    status: "todo",
    priority: "normal",
    due: null,
    estimate_min: null,
    labels: [],
    done_at: null,
    sort: Date.now(),
    resume_note: "",
    resume_at: null,
    created_at: new Date().toISOString(),
    ...fields,
  };
}

/** The sort value that puts a task just before `beforeId` in a column, or at the end. Neighbours keep their values. */
export function sortBetween(column: Pick<Task, "id" | "sort">[], beforeId?: string) {
  const index = beforeId ? column.findIndex((t) => t.id === beforeId) : -1;
  if (index < 0) return (column.at(-1)?.sort ?? 0) + 1;
  return index === 0 ? column[0].sort - 1 : (column[index - 1].sort + column[index].sort) / 2;
}

export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
