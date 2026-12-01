"use client";

import { Tag } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { formatDate, formatHours, formatTime } from "@/lib/dates";
import { byId, taskKey } from "@/lib/workspace/queries";
import { blocksOn, bookedMinutes } from "@/lib/workspace/schedule";
import { BLOCK_KIND, BLOCK_STATUS, type Block } from "@/lib/workspace/types";
import styles from "./planner.module.css";
import { useNow } from "./use-now";

/** The same blocks as a list, day by day. */
export function Agenda({ dates, show }: { dates: string[]; show: (b: Block) => boolean }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const now = useNow();
  const days = dates.map((date) => ({ date, items: blocksOn(ws.blocks, date).filter(show) })).filter((d) => d.items.length);

  if (!days.length)
    return (
      <Empty icon="planner" title="Nothing planned">
        <Button icon="plus" onClick={() => open({ type: "block", draft: { date: dates[0] } })}>
          Plan a block
        </Button>
      </Empty>
    );

  return (
    <div className={styles.agenda}>
      {days.map(({ date, items }) => (
        <section key={date}>
          <header className={styles.agendaDay}>
            <b>{date === now.date ? "Today" : formatDate(date, { weekday: "long" })}</b>
            <span>{formatDate(date, { day: "numeric", month: "long" })}</span>
            <span>{formatHours(bookedMinutes(items))}</span>
          </header>
          {items.map((b) => {
            const live = date === now.date && b.start_min <= now.minute && now.minute < b.start_min + b.dur_min;
            const task = byId(ws.tasks, b.task_id);
            return (
              <button key={b.id} type="button" className={styles.item} data-status={b.status} onClick={() => open({ type: "block", id: b.id })}>
                <span className={styles.time}>
                  <b>{formatTime(b.start_min)}</b>
                  <small>{formatTime(b.start_min + b.dur_min)}</small>
                </span>
                <i className={styles.dot} data-kind={b.kind} aria-hidden="true" />
                <span className={styles.itemText}>
                  <b>{withCode(b.title)}</b>
                  <small>{[BLOCK_KIND[b.kind], byId(ws.projects, b.project_id)?.name, task && taskKey(task, ws.projects)].filter(Boolean).join(", ")}</small>
                </span>
                {live ? <Tag tone="solid">Now</Tag> : b.status !== "planned" ? <Tag>{BLOCK_STATUS[b.status]}</Tag> : <span />}
                <Icon name="next" size={16} />
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
