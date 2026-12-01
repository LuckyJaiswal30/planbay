"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Chip } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { pillSelectClass, Segmented } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { useMediaQuery } from "@/hooks/use-media-query";
import { addDays, formatDate, formatDuration, formatHours, formatTime, isWeekend, today, weekDays } from "@/lib/dates";
import { download, toCsv } from "@/lib/download";
import { counted } from "@/lib/names";
import { byId } from "@/lib/workspace/queries";
import { blocksOn, bookedMinutes } from "@/lib/workspace/schedule";
import { BLOCK_KIND, BLOCK_STATUS, type Block, type BlockKind } from "@/lib/workspace/types";
import { Agenda } from "./agenda";
import styles from "./planner.module.css";
import { DayNumbers, Unplanned, WeekGoal } from "./side-cards";
import { Timeline } from "./timeline";

const KINDS = Object.keys(BLOCK_KIND) as BlockKind[];

export function PlannerView() {
  const { ws, ensureRange, notify } = useWorkspace();
  const { open } = usePanels();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const phone = useMediaQuery("(max-width: 760px)");
  const startsOn = ws.profile.week_start;
  const week = weekDays(params.get("week") ?? today(), startsOn);
  const view = params.get("view") === "agenda" ? "agenda" : "timeline";
  const [weekend, setWeekend] = useState(() => isWeekend(today()));
  const [kinds, setKinds] = useState<BlockKind[]>(KINDS);
  const [projectId, setProjectId] = useState("");
  const [selected, setSelected] = useState(() => (week.includes(today()) ? today() : week[0]));
  const day = week.includes(selected) ? selected : week[0];
  const shownDays = weekend ? week : week.filter((d) => !isWeekend(d));
  const matches = (b: Block) => kinds.includes(b.kind) && (!projectId || b.project_id === projectId);

  const [from, to] = [week[0], week[6]];
  useEffect(() => {
    ensureRange({ from, to }).catch(() => notify("Couldn't load that week. Check your connection.", { tone: "error" }));
  }, [from, to, ensureRange, notify]);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value === null) next.delete(key);
    else next.set(key, value);
    router.replace(next.size ? `${path}?${next}` : path, { scroll: false });
  };

  const showWeek = (start: string | null) => {
    setParam("week", start === null || start === weekDays(today(), startsOn)[0] ? null : start);
    setSelected(start ?? today());
  };

  const exportWeek = () => {
    const rows = ws.blocks.filter((b) => week.includes(b.date)).sort((a, b) => a.date.localeCompare(b.date) || a.start_min - b.start_min);
    const lines = rows.map((b) => [
      b.date,
      formatTime(b.start_min),
      formatTime(b.start_min + b.dur_min),
      b.dur_min,
      BLOCK_KIND[b.kind],
      BLOCK_STATUS[b.status],
      b.title,
      byId(ws.projects, b.project_id)?.name,
      byId(ws.tasks, b.task_id)?.title,
    ]);
    download(`shipdeck-week-${week[0]}.csv`, toCsv([["Date", "Start", "End", "Minutes", "Kind", "Status", "Title", "Project", "Task"], ...lines]), "text/csv");
    notify(`Exported ${counted(rows.length, "block")}`);
  };

  const capacity = ws.profile.day_end - ws.profile.day_start;
  const weekBlocks = ws.blocks.filter((b) => week.includes(b.date));
  const weekBooked = bookedMinutes(weekBlocks);
  const weekDone = bookedMinutes(weekBlocks.filter((b) => b.status === "done"));

  return (
    <>
      <PageHeader
        title="Planner"
        sub={`Week of ${formatDate(week[0], { day: "numeric", month: "long" })}: ${formatHours(weekBooked)} planned, ${formatHours(weekDone)} done. Drag a block to move it and later blocks follow.`}
      >
        <Button icon="download" onClick={exportWeek}>
          Export week
        </Button>
        <Button variant="primary" icon="plus" onClick={() => open({ type: "block", draft: { date: day } })}>
          Plan a block
        </Button>
      </PageHeader>

      <div className={styles.weekRow}>
        <div className={styles.strip} role="group" aria-label="Week">
          <Button icon="prev" variant="ghost" aria-label="Previous week" onClick={() => showWeek(addDays(week[0], -7))} />
          <div className={styles.days}>
            {week.map((d) => {
              const booked = bookedMinutes(blocksOn(ws.blocks, d));
              return (
                <button
                  key={d}
                  type="button"
                  className={styles.weekday}
                  aria-pressed={d === day}
                  aria-label={`${formatDate(d, { weekday: "long", day: "numeric", month: "long" })}, ${booked ? `${formatDuration(booked)} planned` : "nothing planned"}`}
                  onClick={() => setSelected(d)}
                >
                  <span>
                    {d === today() ? "Today" : formatDate(d, { weekday: "short" })}
                    {booked > 0 && <small>{formatHours(booked)}</small>}
                  </span>
                  <b>{formatDate(d, { day: "numeric" })}</b>
                  <i style={{ ["--load" as string]: Math.min(1, booked / (capacity * 0.6)) }} />
                </button>
              );
            })}
          </div>
          <Button icon="next" variant="ghost" aria-label="Next week" onClick={() => showWeek(addDays(week[0], 7))} />
          {!week.includes(today()) && (
            <Button size="sm" onClick={() => showWeek(null)}>
              This week
            </Button>
          )}
        </div>
        <Segmented
          label="View"
          value={view}
          onChange={(v) => setParam("view", v === "agenda" ? "agenda" : null)}
          options={[
            { value: "timeline", label: "Timeline", icon: "timeline" },
            { value: "agenda", label: "Agenda", icon: "list" },
          ]}
        />
      </div>

      <Card aria-label="Week">
        <div className={styles.filters} role="group" aria-label="Show">
          {KINDS.map((k) => (
            <Chip key={k} toggle pressed={kinds.includes(k)} onClick={() => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k])}>
              <Icon name={k} size={14} />
              {BLOCK_KIND[k]}
            </Chip>
          ))}
          <select className={pillSelectClass} value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="Highlight a project">
            <option value="">All projects</option>
            {ws.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        {view === "timeline" ? (
          <>
            <Timeline dates={phone ? [day] : shownDays} dim={(b) => !matches(b)} />
            <div className={styles.legend}>
              {(["planned", "tentative", "done", "link"] as const).map((s) => (
                <span key={s}>
                  <i className={styles.swatch} data-status={s} />
                  {s === "link" ? "Follows" : BLOCK_STATUS[s]}
                </span>
              ))}
              <span>Double-click empty space to add a block</span>
              <button type="button" onClick={() => setWeekend(!weekend)}>
                {weekend ? "Hide weekend" : "Show weekend"}
              </button>
            </div>
          </>
        ) : (
          <Agenda dates={week} show={matches} />
        )}
      </Card>

      <div className={styles.layout}>
        <Card aria-label="Selected day">
          <CardHeader title={day === today() ? "Today, block by block" : `${formatDate(day, { weekday: "long" })}, block by block`} sub="Pick a day in the strip above">
            <Button size="sm" icon="plus" onClick={() => open({ type: "block", draft: { date: day } })}>
              Add
            </Button>
          </CardHeader>
          <Agenda dates={[day]} show={matches} />
        </Card>
        <div className={styles.stack}>
          <DayNumbers date={day} />
          <WeekGoal dates={week} />
        </div>
        <div className={styles.stack}>
          <Unplanned />
        </div>
      </div>
    </>
  );
}
