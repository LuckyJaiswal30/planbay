"use client";

import { useRef, useState } from "react";
import { Tag } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badges";
import { controlClass } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { dueLabel, formatDuration, formatHours } from "@/lib/dates";
import { byId, finishedLongAgo, isOverdue, newTask, taskKey } from "@/lib/workspace/queries";
import { TASK_STATUS, TASK_STATUSES, type Task, type TaskStatus } from "@/lib/workspace/types";
import styles from "./tasks.module.css";
import { withCode } from "./text";
import { useMoveTask } from "./use-move-task";

const estimate = (tasks: Task[]) => tasks.reduce((sum, t) => sum + (t.estimate_min ?? 0), 0);

/** Five columns with drag and drop. Alt and the arrow keys move a focused card between columns. */
export function Board({ tasks, projectId }: { tasks: Task[]; projectId: string | null }) {
  const { open } = usePanels();
  const move = useMoveTask();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [showOld, setShowOld] = useState(false);
  const board = useRef<HTMLDivElement>(null);

  const column = (status: TaskStatus) => {
    const all = tasks.filter((t) => t.status === status);
    if (status !== "done") return { shown: all.sort((a, b) => a.sort - b.sort), hidden: 0 };
    const shown = (showOld ? all : all.filter((t) => !finishedLongAgo(t))).sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""));
    return { shown, hidden: all.length - shown.length };
  };

  const jump = (i: number) => board.current?.children[i]?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });

  return (
    <>
      <nav className={styles.jump} aria-label="Columns">
        {TASK_STATUSES.map((s, i) => (
          <Chip key={s} count={column(s).shown.length} onClick={() => jump(i)}>
            {TASK_STATUS[s]}
          </Chip>
        ))}
      </nav>
      <div className={styles.board} ref={board}>
        {TASK_STATUSES.map((status) => {
          const { shown, hidden } = column(status);
          return (
            <section
              key={status}
              className={styles.column}
              data-over={over === status || undefined}
              aria-label={`${TASK_STATUS[status]}, ${shown.length}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(status);
              }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || dragging;
                const before = (e.target as HTMLElement).closest<HTMLElement>("[data-task]")?.dataset.task;
                setOver(null);
                setDragging(null);
                if (id) move(id, status, before !== id ? before : undefined);
              }}
            >
              <header className={styles.head}>
                <span className={styles.state} data-status={status} aria-hidden="true" />
                <h2>{TASK_STATUS[status]}</h2>
                {status !== "done" && estimate(shown) > 0 && <span className={styles.estimate}>{formatHours(estimate(shown))}</span>}
                <span className={styles.count}>{shown.length}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  icon="plus"
                  aria-label={`Add a task to ${TASK_STATUS[status]}`}
                  onClick={() => open({ type: "task", draft: { status, project_id: projectId } })}
                />
              </header>
              <div className={styles.cards}>
                {shown.map((t) => (
                  <TaskCard key={t.id} task={t} dragging={dragging === t.id} onDrag={setDragging} />
                ))}
                {shown.length === 0 && <p className={styles.empty}>{status === "done" ? "Finished tasks land here." : "Drop a task here."}</p>}
              </div>
              {hidden > 0 && (
                <button type="button" className={styles.more} onClick={() => setShowOld(true)}>
                  Show {hidden} older
                </button>
              )}
              {status !== "done" && <QuickAdd status={status} projectId={projectId} />}
            </section>
          );
        })}
      </div>
    </>
  );
}

function TaskCard({ task, dragging, onDrag }: { task: Task; dragging: boolean; onDrag: (id: string | null) => void }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const move = useMoveTask();
  const project = byId(ws.projects, task.project_id);
  const index = TASK_STATUSES.indexOf(task.status);
  const late = isOverdue(task);
  return (
    <article
      className={styles.card}
      draggable
      tabIndex={0}
      data-task={task.id}
      data-dragging={dragging || undefined}
      data-priority={task.priority}
      aria-label={`${task.title}, ${taskKey(task, ws.projects)}. Enter opens it. Alt and the arrow keys move it between columns.`}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDrag(task.id);
      }}
      onDragEnd={() => onDrag(null)}
      onClick={() => open({ type: "task", id: task.id })}
      onKeyDown={(e) => {
        if (e.key === "Enter") open({ type: "task", id: task.id });
        const step = e.altKey ? (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0) : 0;
        const target = TASK_STATUSES[index + step];
        if (step && target) move(task.id, target);
      }}
    >
      {(project || task.priority === "urgent" || task.priority === "high") && (
        <div className={styles.top}>
          {project && <span className={styles.project}>{project.name}</span>}
          {task.priority === "urgent" && <Tag tone="bad">Urgent</Tag>}
          {task.priority === "high" && <Tag tone="warn">High</Tag>}
        </div>
      )}
      <h3>{withCode(task.title)}</h3>
      {task.labels.length > 0 && (
        <div className={styles.labels}>
          {task.labels.slice(0, 3).map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      )}
      <div className={styles.foot}>
        <span className={`${styles.due} ${late ? styles.late : ""}`}>
          <Icon name={task.status === "done" ? "check" : "clock"} size={13} />
          {task.status === "done" ? "Done" : dueLabel(task.due)}
        </span>
        {task.estimate_min ? <span>{formatDuration(task.estimate_min)}</span> : null}
        <span className={styles.key}>{taskKey(task, ws.projects)}</span>
      </div>
    </article>
  );
}

function QuickAdd({ status, projectId }: { status: TaskStatus; projectId: string | null }) {
  const { ws, update } = useWorkspace();
  const [active, setActive] = useState(false);
  const [title, setTitle] = useState("");

  const add = () => {
    const clean = title.trim();
    if (!clean) return;
    update(
      (d) => {
        d.tasks.push(newTask(d, { title: clean, status, project_id: projectId }));
        return `Added ${clean}`;
      },
      { undo: true },
    );
    setTitle("");
  };

  if (!active)
    return (
      <button type="button" className={styles.quickAdd} onClick={() => setActive(true)}>
        <Icon name="plus" size={15} /> Add a task
      </button>
    );
  return (
    <input
      className={controlClass}
      autoFocus
      value={title}
      aria-label="New task title"
      placeholder={`Task title${projectId ? ` in ${byId(ws.projects, projectId)?.key}` : ""}, then Enter`}
      onChange={(e) => setTitle(e.target.value)}
      onBlur={() => !title.trim() && setActive(false)}
      onKeyDown={(e) => {
        if (e.key === "Enter") add();
        if (e.key === "Escape") {
          setTitle("");
          setActive(false);
        }
      }}
    />
  );
}
