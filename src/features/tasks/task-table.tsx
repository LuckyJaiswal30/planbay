"use client";

import { useState } from "react";
import { Tag } from "@/components/ui/badges";
import { Card, Empty } from "@/components/ui/card";
import { CheckButton, rowLinkClass, SortHeader, Table, type Sort } from "@/components/ui/layout";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { dueLabel } from "@/lib/dates";
import { byId, isOverdue, taskKey } from "@/lib/workspace/queries";
import { PRIORITY, PRIORITY_RANK, TASK_STATUS, TASK_STATUSES, type Task } from "@/lib/workspace/types";
import styles from "./tasks.module.css";
import { withCode } from "./text";
import { useMoveTask } from "./use-move-task";

type Key = "key" | "title" | "project" | "status" | "priority" | "due";

export function TaskTable({ tasks }: { tasks: Task[] }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const move = useMoveTask();
  const [sort, setSort] = useState<Sort<Key>>({ key: "due", dir: 1 });

  const valueOf = (t: Task): string | number => {
    if (sort.key === "key") return taskKey(t, ws.projects);
    if (sort.key === "project") return byId(ws.projects, t.project_id)?.name ?? "~";
    if (sort.key === "status") return TASK_STATUSES.indexOf(t.status);
    if (sort.key === "priority") return PRIORITY_RANK[t.priority];
    if (sort.key === "due") return t.due ?? "9999";
    return t.title.toLowerCase();
  };
  const rows = tasks.toSorted((a, b) => {
    const doneLast = Number(a.status === "done") - Number(b.status === "done");
    if (doneLast && sort.key !== "status") return doneLast;
    const x = valueOf(a);
    const y = valueOf(b);
    return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
  });

  if (!rows.length)
    return (
      <Card>
        <Empty icon="tasks" title="No tasks match">
          <p>Clear a filter or add a task.</p>
        </Empty>
      </Card>
    );

  const header = (id: Key, label: string) => <SortHeader id={id} label={label} sort={sort} onSort={setSort} />;
  return (
    <Card>
      <Table>
        <thead>
          <tr>
            <th>
              <span className="sr-only">Done</span>
            </th>
            {header("key", "Key")}
            {header("title", "Task")}
            {header("project", "Project")}
            {header("status", "Status")}
            {header("priority", "Priority")}
            {header("due", "Due")}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} data-done={t.status === "done" || undefined}>
              <td>
                <CheckButton
                  checked={t.status === "done"}
                  label={`${t.status === "done" ? "Reopen" : "Finish"} ${t.title}`}
                  onToggle={() => move(t.id, t.status === "done" ? "todo" : "done")}
                />
              </td>
              <td>
                <code>{taskKey(t, ws.projects)}</code>
              </td>
              <td>
                <button type="button" className={rowLinkClass} onClick={() => open({ type: "task", id: t.id })}>
                  {withCode(t.title)}
                </button>
              </td>
              <td>{byId(ws.projects, t.project_id)?.name ?? "No project"}</td>
              <td>
                <Tag>{TASK_STATUS[t.status]}</Tag>
              </td>
              <td>
                <Tag tone={t.priority === "urgent" ? "bad" : t.priority === "high" ? "warn" : undefined}>{PRIORITY[t.priority]}</Tag>
              </td>
              <td className={isOverdue(t) ? styles.late : undefined}>{t.status === "done" ? "Done" : dueLabel(t.due)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
