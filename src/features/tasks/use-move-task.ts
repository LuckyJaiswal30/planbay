"use client";

import { useWorkspace } from "@/features/workspace/store";
import { sortBetween, taskKey } from "@/lib/workspace/queries";
import { TASK_STATUS, type TaskStatus } from "@/lib/workspace/types";

/** Moves a task to a column, optionally in front of another card. Finishing one stamps done_at and lands in the activity feed. */
export function useMoveTask() {
  const { ws, update } = useWorkspace();
  return (id: string, status: TaskStatus, beforeId?: string) => {
    const task = ws.tasks.find((t) => t.id === id);
    if (!task) return;
    const finishing = status === "done" && task.status !== "done";
    update(
      (d) => {
        const t = d.tasks.find((x) => x.id === id)!;
        const changed = t.status !== status;
        t.status = status;
        t.done_at = status === "done" ? (t.done_at ?? new Date().toISOString()) : null;
        t.sort = sortBetween(
          d.tasks.filter((x) => x.status === status && x.id !== id).sort((a, b) => a.sort - b.sort),
          beforeId,
        );
        return changed ? `${t.title} moved to ${TASK_STATUS[status]}` : undefined;
      },
      { undo: true, log: finishing ? { kind: "done", text: `Shipped ${taskKey(task, ws.projects)}: ${task.title}`, href: `/tasks?open=${id}` } : undefined },
    );
  };
}
