"use client";

import { useEffect, useState } from "react";
import { Meter } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { formatClock, formatDate, formatDuration, formatTime, minutesNow, today } from "@/lib/dates";
import { byId } from "@/lib/workspace/queries";
import { blockAt, blocksOn, settle } from "@/lib/workspace/schedule";
import styles from "./overview.module.css";

function useMinute() {
  const [now, setNow] = useState(minutesNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(minutesNow()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** What's happening now with a running timer, or what's next, plus the rest of today. */
export function NowCard({ className }: { className?: string }) {
  const { ws, update } = useWorkspace();
  const { open } = usePanels();
  const now = useMinute();
  const date = today();
  const day = { start: ws.profile.day_start, end: ws.profile.day_end };
  const running = blockAt(ws.blocks, date, now);
  const current = running?.status === "done" ? undefined : running;
  const upcoming = blocksOn(ws.blocks, date).filter((b) => b.start_min > now && b.status !== "skipped" && b.kind !== "break");
  const headline = current ?? upcoming[0];
  const later = current ? upcoming : upcoming.slice(1);
  const project = byId(ws.projects, headline?.project_id);

  const extend = () =>
    headline &&
    update(
      (d) => {
        const b = d.blocks.find((x) => x.id === headline.id)!;
        if (current) b.dur_min = Math.min(b.dur_min + 15, day.end - b.start_min);
        else b.start_min = Math.min(b.start_min + 15, day.end - b.dur_min);
        const pushed = settle(d.blocks, b, day).length;
        return `${current ? `${b.title} runs until ${formatTime(b.start_min + b.dur_min)}` : `${b.title} starts at ${formatTime(b.start_min)}`}${pushed ? `, ${pushed} after it moved` : ""}`;
      },
      { undo: true },
    );

  const task = byId(ws.tasks, headline?.task_id);

  /** Finishes the block and, when it was for an open task, asks where you left off. */
  const finish = () => {
    if (!current) return;
    update(
      (d) => {
        d.blocks.find((x) => x.id === current.id)!.status = "done";
        return `Done: ${current.title}`;
      },
      { undo: true, log: { kind: "done", text: `Finished ${current.title}`, href: "/planner" } },
    );
    if (task && task.status !== "done") open({ type: "resume", taskId: task.id });
  };

  return (
    <Card dark className={className} aria-labelledby="now-title">
      <CardHeader id="now-title" title={current ? "Now" : "Next up"} sub={formatDate(date, { weekday: "long" })}>
        <span className={styles.live} data-on={current ? true : undefined} aria-hidden="true" />
      </CardHeader>
      {headline ? (
        <div className={styles.now}>
          <p className={styles.when}>{current ? `${formatDuration(current.start_min + current.dur_min - now)} left` : `In ${formatDuration(headline.start_min - now)}`}</p>
          <h3>{headline.title}</h3>
          <p className={styles.meta}>
            <Icon name={headline.kind} size={14} />
            <span>
              {formatTime(headline.start_min)}–{formatTime(headline.start_min + headline.dur_min)}
              {project && `, ${project.name}`}
            </span>
          </p>
          {task?.resume_note && task.status !== "done" && (
            <p className={styles.resume}>
              <Icon name="undo" size={14} />
              <span>
                <b>Last time:</b> {task.resume_note}
              </span>
            </p>
          )}
          {current && (
            <div className={styles.timer}>
              <span>{formatClock((now - current.start_min) * 60)}</span>
              <Meter value={now - current.start_min} max={current.dur_min} />
            </div>
          )}
          <div className={styles.actions}>
            <Button size="sm" onClick={extend}>
              +15 min
            </Button>
            {current && (
              <Button size="sm" icon="pause" onClick={() => open({ type: "interrupt" })}>
                Interrupted
              </Button>
            )}
            {current ? (
              <Button variant="primary" size="sm" icon="check" onClick={finish}>
                Done
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => open({ type: "block", id: headline.id })}>
                Open
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.now}>
          <h3>Nothing else planned today</h3>
          <p className={styles.meta}>Plan a block, or call it a day.</p>
          <div className={styles.actions}>
            <Button variant="primary" size="sm" icon="plus" onClick={() => open({ type: "block" })}>
              Plan a block
            </Button>
          </div>
        </div>
      )}
      {later.length > 0 && (
        <div className={styles.next}>
          <p>After that</p>
          {later.slice(0, 3).map((b) => (
            <button key={b.id} type="button" onClick={() => open({ type: "block", id: b.id })}>
              <time>{formatTime(b.start_min)}</time>
              <span>
                <b>{withCode(b.title)}</b>
                <small>{byId(ws.projects, b.project_id)?.name ?? formatDuration(b.dur_min)}</small>
              </span>
              <Icon name="next" size={16} />
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}
