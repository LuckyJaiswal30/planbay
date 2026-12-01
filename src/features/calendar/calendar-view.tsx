"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Chip } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Empty, PageHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Note } from "@/components/ui/layout";
import { usePanels, type Panel } from "@/features/panels/panels";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { useMediaQuery } from "@/hooks/use-media-query";
import { addDays, addMonths, dueLabel, formatDate, formatHours, formatTime, monthGrid, startOfMonth, today } from "@/lib/dates";
import { counted } from "@/lib/names";
import { taskKey } from "@/lib/workspace/queries";
import { blocksOn, bookedMinutes } from "@/lib/workspace/schedule";
import { EVENT_KIND, STAGES, type EventKind } from "@/lib/workspace/types";
import styles from "./calendar.module.css";

type Kind = EventKind | "task";
type Item = { key: string; date: string; time: number | null; title: string; kind: Kind; detail: string; panel: Panel };

const KINDS: Kind[] = ["meeting", "deadline", "release", "personal", "reminder", "task"];
const KIND_NAME: Record<Kind, string> = { ...EVENT_KIND, task: "Tasks due" };
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export function CalendarView() {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const params = useSearchParams();
  const [selected, setSelected] = useState(params.get("day") ?? today());
  const [month, setMonth] = useState(() => startOfMonth(selected));
  const [kinds, setKinds] = useState(KINDS);
  const phone = useMediaQuery("(max-width: 700px)");
  const [picked, setLayout] = useState<"month" | "list" | null>(null);
  const layout = picked ?? (phone ? "list" : "month");
  const now = today();

  const items: Item[] = [
    ...ws.events.map((e) => ({
      key: e.id,
      date: e.date,
      time: e.start_min,
      title: e.title,
      kind: e.kind,
      detail: e.start_min === null ? "All day" : formatTime(e.start_min),
      panel: { type: "event", id: e.id } as Panel,
    })),
    ...ws.tasks
      .filter((t) => t.due && t.status !== "done")
      .map((t) => ({
        key: t.id,
        date: t.due!,
        time: null,
        title: t.title,
        kind: "task" as const,
        detail: `${taskKey(t, ws.projects)} due`,
        panel: { type: "task", id: t.id } as Panel,
      })),
    ...ws.projects
      .filter((p) => p.due && p.status !== "shipped")
      .map((p) => ({
        key: `project-${p.id}`,
        date: p.due!,
        time: null,
        title: `${p.name} target`,
        kind: "deadline" as const,
        detail: STAGES[p.stage],
        panel: { type: "project", id: p.id } as Panel,
      })),
  ]
    .filter((i) => kinds.includes(i.kind))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? -1) - (b.time ?? -1));

  const on = (date: string) => items.filter((i) => i.date === date);
  const grid = monthGrid(month, ws.profile.week_start);
  const inMonth = (date: string) => date.startsWith(month.slice(0, 7));
  const ahead = items.filter((i) => i.kind !== "meeting" && i.kind !== "personal" && i.kind !== "reminder" && i.date >= now).slice(0, 6);
  const dayBlocks = blocksOn(ws.blocks, selected).filter((b) => b.status !== "skipped");

  const select = (date: string) => {
    setSelected(date);
    if (!inMonth(date)) setMonth(startOfMonth(date));
  };

  return (
    <>
      <PageHeader title="Calendar" sub="Meetings, deadlines and releases. Task due dates and project targets appear on their own.">
        <Button variant="primary" icon="plus" onClick={() => open({ type: "event", draft: { date: selected } })}>
          Add event
        </Button>
      </PageHeader>

      <div className={styles.layout}>
        <Card>
          <div className={styles.bar}>
            <div>
              <h2>{formatDate(month, { month: "long", year: "numeric" })}</h2>
              <Button icon="prev" size="sm" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))} />
              <Button size="sm" onClick={() => select(now)}>
                Today
              </Button>
              <Button icon="next" size="sm" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} />
            </div>
            <Segmented
              small
              label="Layout"
              value={layout}
              onChange={setLayout}
              options={[
                { value: "month", label: "Month", icon: "grid" },
                { value: "list", label: "List", icon: "list" },
              ]}
            />
          </div>
          <div className={styles.filters} role="group" aria-label="Show">
            {KINDS.map((k) => (
              <Chip key={k} toggle pressed={kinds.includes(k)} onClick={() => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k])}>
                <i className={styles.key} data-kind={k} />
                {KIND_NAME[k]}
              </Chip>
            ))}
          </div>

          {layout === "month" ? (
            <div className={styles.scroll}>
              <div className={styles.grid} role="grid" aria-label={formatDate(month, { month: "long", year: "numeric" })}>
                {grid.slice(0, 7).map((d) => (
                  <div key={d} className={styles.dow} role="columnheader">
                    {formatDate(d, { weekday: "short" })}
                  </div>
                ))}
                {grid.map((date) => {
                  const list = on(date);
                  const booked = bookedMinutes(blocksOn(ws.blocks, date));
                  return (
                    <div
                      key={date}
                      role="gridcell"
                      tabIndex={date === selected ? 0 : -1}
                      data-day={date}
                      className={styles.day}
                      data-out={!inMonth(date) || undefined}
                      data-today={date === now || undefined}
                      aria-selected={date === selected}
                      aria-label={`${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}, ${counted(list.length, "item")}`}
                      onClick={() => setSelected(date)}
                      onDoubleClick={() => open({ type: "event", draft: { date } })}
                      onKeyDown={(e) => {
                        if (!STEPS[e.key]) return;
                        e.preventDefault();
                        const next = addDays(date, STEPS[e.key]);
                        select(next);
                        requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus());
                      }}
                    >
                      <span className={styles.num}>
                        <b>{Number(date.slice(8))}</b>
                        {booked > 0 && <small>{formatHours(booked)}</small>}
                      </span>
                      {list.slice(0, 3).map((i) => (
                        <button
                          key={i.key}
                          type="button"
                          className={styles.event}
                          onClick={(e) => {
                            e.stopPropagation();
                            open(i.panel);
                          }}
                        >
                          <i className={styles.key} data-kind={i.kind} />
                          <span>
                            {i.time !== null && `${formatTime(i.time)} `}
                            {withCode(i.title)}
                          </span>
                        </button>
                      ))}
                      {list.length > 3 && <span className={styles.more}>+{list.length - 3} more</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <ItemList items={items.filter((i) => inMonth(i.date))} empty="Nothing this month." label={(i) => `${KIND_NAME[i.kind]}, ${i.detail}`} />
          )}
        </Card>

        <div className={styles.stack}>
          <Card aria-label="Selected day">
            <CardHeader
              title={selected === now ? "Today" : formatDate(selected, { weekday: "long" })}
              sub={formatDate(selected, { day: "numeric", month: "long", year: "numeric" })}
            >
              <Button size="sm" icon="plus" aria-label="Add an event on this day" onClick={() => open({ type: "event", draft: { date: selected } })} />
            </CardHeader>
            <ItemList items={on(selected)} empty="Nothing on this day. Double-click a day to add an event." label={(i) => `${KIND_NAME[i.kind]}, ${i.detail}`} />
            {dayBlocks.length > 0 && (
              <Note>
                <Icon name="planner" size={14} /> {dayBlocks.length} planned blocks, {formatHours(bookedMinutes(dayBlocks))}
              </Note>
            )}
          </Card>
          <Card dark aria-label="Deadlines ahead">
            <CardHeader title="Deadlines ahead" sub="Targets, releases and due tasks" />
            <ItemList items={ahead} empty="No deadlines coming up." label={(i) => dueLabel(i.date)} />
          </Card>
        </div>
      </div>
    </>
  );
}

function ItemList({ items, empty, label }: { items: Item[]; empty: string; label: (item: Item) => string }) {
  const { open } = usePanels();
  if (!items.length) return empty.endsWith("month.") ? <Empty icon="calendar" title={empty} /> : <Note>{empty}</Note>;
  return (
    <ul className={styles.list}>
      {items.map((i) => (
        <li key={i.key}>
          <button type="button" onClick={() => open(i.panel)}>
            <span className={styles.date}>
              <b>{Number(i.date.slice(8))}</b>
              <small>{formatDate(i.date, { month: "short" })}</small>
            </span>
            <span className={styles.text}>
              <b>{withCode(i.title)}</b>
              <small>{label(i)}</small>
            </span>
            <i className={styles.key} data-kind={i.kind} />
          </button>
        </li>
      ))}
    </ul>
  );
}
