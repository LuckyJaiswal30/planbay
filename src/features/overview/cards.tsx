"use client";

import Link from "next/link";
import { Meter, Tag } from "@/components/ui/badges";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Sparkline } from "@/components/ui/charts";
import { Icon } from "@/components/ui/icon";
import { CheckButton, Note } from "@/components/ui/layout";
import { usePanels, type Panel } from "@/features/panels/panels";
import { useNow } from "@/features/planner/use-now";
import { withCode } from "@/features/tasks/text";
import { useMoveTask } from "@/features/tasks/use-move-task";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, daysBetween, dueLabel, formatDate, formatHours, formatTime, today, weekDays } from "@/lib/dates";
import { lowerFirst } from "@/lib/names";
import { focusMinutes } from "@/lib/workspace/blocks";
import { byId, doneOn, isOverdue, openTasks, taskKey } from "@/lib/workspace/queries";
import { averageProgress } from "@/lib/workspace/stats";
import { PRIORITY_RANK, STAGES } from "@/lib/workspace/types";
import styles from "./overview.module.css";

export function WeekNumbers({ className }: { className?: string }) {
  const { ws } = useWorkspace();
  const week = weekDays(today(), ws.profile.week_start);
  const lastWeek = week.map((d) => addDays(d, -7));
  const goal = ws.profile.focus_goal_hours * 60;
  const done = focusMinutes(ws.blocks, { dates: week, done: true });
  const open = openTasks(ws);
  const late = open.filter((t) => isOverdue(t)).length;
  const shipped = (dates: string[]) => ws.tasks.filter((t) => t.done_at && dates.includes(doneOn(t)!)).length;
  const change = shipped(week) - shipped(lastWeek);
  return (
    <Card className={`${styles.readout} ${className}`} aria-label="This week in numbers">
      <div className={styles.cell}>
        <span className={styles.label}>
          <Icon name="focus" size={16} /> Focus this week
        </span>
        <div className={styles.cellBody}>
          <div className={styles.split}>
            <p className={styles.value}>
              {formatHours(done)}
              <small> of {ws.profile.focus_goal_hours}h</small>
            </p>
            <Sparkline values={week.map((d) => focusMinutes(ws.blocks, { dates: [d] }))} />
          </div>
          <Meter value={done} max={goal} />
          <p className={styles.note}>
            {Math.round((done / goal) * 100)}% of your goal, {formatHours(focusMinutes(ws.blocks, { dates: week }))} planned
          </p>
        </div>
      </div>
      <div className={styles.cell}>
        <span className={styles.label}>
          <Icon name="tasks" size={16} /> Open tasks
        </span>
        <div className={styles.cellBody}>
          <p className={styles.value}>{open.length}</p>
          <div className={styles.facts}>
            <Tag>{ws.tasks.filter((t) => t.status === "review").length} in review</Tag>
            <Tag tone={late ? "bad" : undefined}>{late} late</Tag>
          </div>
        </div>
      </div>
      <div className={styles.cell}>
        <span className={styles.label}>
          <Icon name="check" size={16} /> Shipped
        </span>
        <div className={styles.cellBody}>
          <p className={styles.value}>{shipped(week)}</p>
          <p className={styles.note}>{change === 0 ? "Same as last week" : change > 0 ? `${change} more than last week` : `${-change} fewer than last week`}</p>
        </div>
      </div>
      <div className={styles.cell}>
        <span className={styles.label}>
          <Icon name="projects" size={16} /> Active projects
        </span>
        <div className={styles.cellBody}>
          <p className={styles.value}>{ws.projects.filter((p) => p.status === "active").length}</p>
          <p className={styles.note}>{Math.round(averageProgress(ws.projects))}% average progress</p>
        </div>
      </div>
    </Card>
  );
}

export function ProjectProgress({ className }: { className?: string }) {
  const { ws } = useWorkspace();
  const active = ws.projects.filter((p) => p.status === "active").sort((a, b) => b.progress - a.progress);
  return (
    <Card className={`${styles.column} ${className}`} aria-labelledby="progress-title">
      <CardHeader id="progress-title" title="Project progress" sub="Average across active projects" />
      <p className={styles.big}>
        {averageProgress(ws.projects).toFixed(1)}
        <small>%</small>
      </p>
      {active.length === 0 ? (
        <Note>No active projects yet.</Note>
      ) : (
        <ul className={styles.progress}>
          {active.slice(0, 5).map((p) => (
            <li key={p.id}>
              <Link href={`/projects?open=${p.id}`}>
                <span>
                  {p.name}
                  <small>{STAGES[p.stage]}</small>
                </span>
                <b>{p.progress}%</b>
              </Link>
              <Meter value={p.progress} max={100} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function UpNext({ className }: { className?: string }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const move = useMoveTask();
  const tasks = openTasks(ws)
    .filter((t) => t.status !== "backlog")
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority])
    .slice(0, 6);
  return (
    <Card className={className} aria-labelledby="next-title">
      <CardHeader id="next-title" title="Up next" sub="Soonest due first">
        <Link className={buttonClass({ size: "sm" })} href="/tasks">
          All tasks
        </Link>
      </CardHeader>
      {tasks.length === 0 ? (
        <Note>Nothing due. Add a task to get going.</Note>
      ) : (
        <ul className={styles.rows}>
          {tasks.map((t) => (
            <li key={t.id}>
              <CheckButton checked={false} label={`Mark ${t.title} done`} onToggle={() => move(t.id, "done")} />
              <button type="button" className={styles.rowMain} onClick={() => open({ type: "task", id: t.id })}>
                <b>{withCode(t.title)}</b>
                <small>{taskKey(t, ws.projects)}</small>
              </button>
              {t.priority === "urgent" || t.priority === "high" ? (
                <Tag tone={t.priority === "urgent" ? "bad" : "warn"}>{t.priority === "urgent" ? "Urgent" : "High"}</Tag>
              ) : (
                <span />
              )}
              <span className={isOverdue(t) ? styles.late : styles.due}>{dueLabel(t.due)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function PinnedNote({ className }: { className?: string }) {
  const { ws } = useWorkspace();
  const note = ws.notes.toSorted((a, b) => Number(b.pinned) - Number(a.pinned) || (b.updated_at ?? b.created_at).localeCompare(a.updated_at ?? a.created_at))[0];
  return (
    <Card dark className={`${styles.column} ${className}`} aria-labelledby="note-title">
      <CardHeader id="note-title" title={note?.pinned ? "Pinned note" : "Latest note"} sub={note ? (byId(ws.projects, note.project_id)?.name ?? "Library") : "Library"} />
      {note ? (
        <>
          <h3 className={styles.pinnedTitle}>{note.title || "Untitled"}</h3>
          <p className={styles.pinnedBody}>{note.body.slice(0, 300)}</p>
          <Link className={`${buttonClass({ size: "sm" })} ${styles.end}`} href={`/library?note=${note.id}`}>
            Open note <Icon name="go" size={14} />
          </Link>
        </>
      ) : (
        <Note>Notes you pin show up here.</Note>
      )}
    </Card>
  );
}

export function ComingUp({ className }: { className?: string }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const { date, minute } = useNow();
  const items = [
    ...ws.events
      .filter((e) => e.date > date || (e.date === date && (e.start_min === null || e.start_min >= minute)))
      .map((e) => ({
        id: e.id,
        date: e.date,
        at: e.start_min ?? -1,
        title: e.title,
        detail: e.start_min === null ? "All day" : formatTime(e.start_min),
        panel: { type: "event", id: e.id } as Panel,
      })),
    ...ws.projects
      .filter((p) => p.due && p.due >= date && p.status !== "shipped")
      .map((p) => ({ id: p.id, date: p.due!, at: -1, title: `${p.name} target`, detail: STAGES[p.stage], panel: { type: "project", id: p.id } as Panel })),
  ]
    .filter((i) => daysBetween(date, i.date) <= 21)
    .sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at)
    .slice(0, 5);
  return (
    <Card className={className} aria-labelledby="soon-title">
      <CardHeader id="soon-title" title="Coming up" sub="Next three weeks">
        <Button size="sm" icon="plus" aria-label="Add an event" onClick={() => open({ type: "event" })} />
      </CardHeader>
      {items.length === 0 ? (
        <Note>Nothing on the calendar. Add deadlines and meetings to see them here.</Note>
      ) : (
        <ul className={styles.dates}>
          {items.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => open(i.panel)}>
                <span>
                  <b>{formatDate(i.date, { day: "numeric" })}</b>
                  <small>{formatDate(i.date, { month: "short" })}</small>
                </span>
                <span>
                  <b>{withCode(i.title)}</b>
                  <small>
                    {i.detail}, {lowerFirst(dueLabel(i.date))}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
