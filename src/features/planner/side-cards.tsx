"use client";

import { Meter } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Note } from "@/components/ui/layout";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, formatDate, formatDuration, formatHours, today } from "@/lib/dates";
import { focusMinutes } from "@/lib/workspace/blocks";
import { calibration, planLength } from "@/lib/workspace/insights";
import { taskKey } from "@/lib/workspace/queries";
import { blocksOn, bookedMinutes } from "@/lib/workspace/schedule";
import styles from "./planner.module.css";

export function DayNumbers({ date }: { date: string }) {
  const { ws } = useWorkspace();
  const items = blocksOn(ws.blocks, date).filter((b) => b.status !== "skipped");
  const capacity = ws.profile.day_end - ws.profile.day_start;
  const booked = bookedMinutes(items);
  const meetings = items.filter((b) => b.kind === "meeting").reduce((sum, b) => sum + b.dur_min, 0);
  const name = date === today() ? "Today" : formatDate(date, { weekday: "long" });
  return (
    <Card dark aria-label="Day in numbers">
      <CardHeader title={`${name} in numbers`} sub={formatDate(date, { day: "numeric", month: "long" })} />
      <div className={styles.numbers}>
        <div className={styles.wide}>
          <small>Focus planned</small>
          <b>{formatHours(focusMinutes(items))}</b>
          <small>
            {formatHours(booked)} of {formatHours(capacity)} booked
          </small>
        </div>
        <div>
          <small>Blocks</small>
          <b>{items.length}</b>
        </div>
        <div>
          <small>Done</small>
          <b>{items.filter((b) => b.status === "done").length}</b>
        </div>
        <div>
          <small>Meetings</small>
          <b>{formatHours(meetings)}</b>
        </div>
        <div>
          <small>Free</small>
          <b>{formatHours(Math.max(0, capacity - booked))}</b>
        </div>
      </div>
    </Card>
  );
}

export function WeekGoal({ dates }: { dates: string[] }) {
  const { ws } = useWorkspace();
  const goal = ws.profile.focus_goal_hours * 60;
  const done = focusMinutes(ws.blocks, { dates, done: true });
  const planned = focusMinutes(ws.blocks, { dates });
  return (
    <Card aria-label="Focus goal">
      <CardHeader title="Focus goal" sub={`${ws.profile.focus_goal_hours}h a week. Change it in Settings.`} />
      <div className={styles.goalRow}>
        <span>Done</span>
        <b>{formatHours(done)}</b>
      </div>
      <Meter value={done} max={goal} label={`${formatHours(done)} done of ${formatHours(goal)}`} />
      <div className={styles.goalRow}>
        <span>Planned</span>
        <b>{formatHours(planned)}</b>
      </div>
      <Meter value={planned} max={goal} tone={planned > goal * 1.25 ? "warn" : undefined} label={`${formatHours(planned)} planned of ${formatHours(goal)}`} />
      <Note>{planned >= goal ? "Enough focus planned for the week." : `Plan ${formatHours(goal - planned)} more to reach your goal.`}</Note>
    </Card>
  );
}

/** Hours planned and done for each day, plus the week. Picking a day selects it everywhere on the page. */
export function WeekSummary({ dates, selected, onSelect }: { dates: string[]; selected: string; onSelect: (date: string) => void }) {
  const { ws } = useWorkspace();
  const capacity = ws.profile.day_end - ws.profile.day_start;
  const days = dates.map((date) => {
    const items = blocksOn(ws.blocks, date);
    const booked = bookedMinutes(items);
    return { date, booked, done: bookedMinutes(items.filter((b) => b.status === "done")), full: booked > capacity * 0.75 };
  });
  const booked = days.reduce((sum, d) => sum + d.booked, 0);
  const done = days.reduce((sum, d) => sum + d.done, 0);
  return (
    <div className={styles.summary} role="group" aria-label="Hours by day">
      {days.map((d) => (
        <button key={d.date} type="button" className={styles.summaryDay} aria-pressed={d.date === selected} onClick={() => onSelect(d.date)}>
          <span>
            {formatDate(d.date, { weekday: "short" })}
            {d.full && <em>Full</em>}
          </span>
          <b>{d.booked ? formatHours(d.booked) : "Free"}</b>
          <small>{d.booked ? `${formatHours(d.done)} done` : "Nothing planned"}</small>
          <Meter value={d.done} max={Math.max(d.booked, 1)} />
        </button>
      ))}
      <div className={styles.summaryDay}>
        <span>Week</span>
        <b>{formatHours(booked)}</b>
        <small>{formatHours(done)} done</small>
        <Meter value={done} max={Math.max(booked, 1)} />
      </div>
    </div>
  );
}

/** Open tasks due within a week that have no time set aside yet. */
export function Unplanned() {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const date = today();
  const soon = addDays(date, 7);
  const planned = new Set(ws.blocks.filter((b) => b.date >= date && b.task_id).map((b) => b.task_id));
  const { factor } = calibration(ws);
  const tasks = ws.tasks
    .filter((t) => t.status !== "done" && t.status !== "backlog" && !planned.has(t.id) && (!t.due || t.due <= soon))
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"))
    .slice(0, 6);
  return (
    <Card aria-label="Not planned yet">
      <CardHeader title="Not planned yet" sub="Open tasks due within a week with no time set aside" />
      {tasks.length === 0 ? (
        <Note>Every task due this week has time planned.</Note>
      ) : (
        <ul className={styles.plan}>
          {tasks.map((t) => (
            <li key={t.id}>
              <span>
                <b>{t.title}</b>
                <small>
                  {taskKey(t, ws.projects)}
                  {t.estimate_min ? `, ${formatDuration(planLength(ws, t, factor))} to plan` : ""}
                </small>
              </span>
              <Button
                size="sm"
                icon="planner"
                onClick={() => open({ type: "block", draft: { title: t.title, task_id: t.id, project_id: t.project_id, date, dur_min: planLength(ws, t, factor) } })}
              >
                Plan time
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
