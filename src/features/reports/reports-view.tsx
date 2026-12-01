"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { Meter } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { AreaChart, Bars } from "@/components/ui/charts";
import { Segmented } from "@/components/ui/form";
import { Note, Table, Toolbar } from "@/components/ui/layout";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, formatHours, today } from "@/lib/dates";
import { download, toCsv } from "@/lib/download";
import { isFocus } from "@/lib/workspace/blocks";
import { doneOn } from "@/lib/workspace/queries";
import { weeklySeries, type WeekStats } from "@/lib/workspace/stats";
import { BLOCK_KIND, STAGES, type BlockKind } from "@/lib/workspace/types";
import { InterruptionsCard } from "@/features/interruptions/interruptions-card";
import { EstimatesCard } from "./estimates-card";
import { Heatmap } from "./heatmap";
import { useWeeklyReview } from "./use-weekly-review";
import styles from "./reports.module.css";

type Metric = "focus" | "shipped" | "onTime" | "meetings";

const hours = (v: number) => `${Math.round(v * 10) / 10}h`;

const METRICS: Record<Metric, { label: string; note: string; format: (v: number) => string; unit: string; higherIsBetter: boolean; read: (w: WeekStats) => number | null }> = {
  focus: {
    label: "Focus hours",
    note: "Finished focus and learning time. The dashed line is what you planned.",
    format: hours,
    unit: "h",
    higherIsBetter: true,
    read: (w) => w.focusDone,
  },
  shipped: { label: "Tasks shipped", note: "Tasks moved to Done each week.", format: (v) => String(Math.round(v)), unit: "", higherIsBetter: true, read: (w) => w.shipped },
  onTime: {
    label: "On time",
    note: "Shipped tasks finished on or before their due date.",
    format: (v) => `${Math.round(v)}%`,
    unit: "%",
    higherIsBetter: true,
    read: (w) => w.onTime,
  },
  meetings: { label: "Meetings", note: "Hours spent in meetings.", format: hours, unit: "h", higherIsBetter: false, read: (w) => w.meetings },
};

export function ReportsView() {
  const { ws, notify } = useWorkspace();
  const writeWeek = useWeeklyReview();
  const params = useSearchParams();
  const router = useRouter();
  const fromReminder = params.get("review") === "1";
  const openReview = useEffectEvent(() => {
    router.replace("/reports", { scroll: false });
    writeWeek();
  });
  useEffect(() => {
    if (fromReminder) openReview();
  }, [fromReminder]);
  const [metric, setMetric] = useState<Metric>("focus");
  const [weeks, setWeeks] = useState<"6" | "12">("12");
  const count = Number(weeks);
  const series = weeklySeries(ws, count, ws.profile.week_start);
  const m = METRICS[metric];
  const values = series.map(m.read);
  const known = values.filter((v): v is number => v !== null);
  const dueShipped = series.reduce((sum, w) => sum + w.dueShipped, 0);
  const onTimeCount = series.reduce((sum, w) => sum + w.onTimeCount, 0);
  const total = metric === "onTime" ? (dueShipped ? Math.round((onTimeCount / dueShipped) * 100) : null) : known.reduce((a, b) => a + b, 0);
  const average = metric === "onTime" ? total : known.reduce((a, b) => a + b, 0) / series.length;
  const best = series.reduce<WeekStats | null>((b, w) => (m.read(w) !== null && (b === null || m.read(w)! > m.read(b)!) ? w : b), null);
  const [previous, current] = values.slice(-2);
  const delta = current !== null && previous !== null ? current - previous : null;
  const show = (v: number | null) => (v === null ? "None yet" : m.format(v));

  const days = new Set(Array.from({ length: count * 7 }, (_, i) => addDays(series[0].start, i)));
  const byProject = ws.projects
    .map((p) => {
      const blocks = ws.blocks.filter((b) => b.project_id === p.id && days.has(b.date) && isFocus(b));
      const done = blocks.filter((b) => b.status === "done").reduce((sum, b) => sum + b.dur_min, 0);
      const planned = blocks.filter((b) => b.status !== "skipped").reduce((sum, b) => sum + b.dur_min, 0);
      const shipped = ws.tasks.filter((t) => t.project_id === p.id && t.done_at && days.has(doneOn(t)!)).length;
      return { p, done, planned, shipped };
    })
    .filter((x) => x.planned > 0 || x.shipped > 0)
    .sort((a, b) => b.done - a.done);
  const mostDone = Math.max(1, ...byProject.map((x) => x.done));
  const byKind = (Object.keys(BLOCK_KIND) as BlockKind[])
    .map((kind) => ({ kind, minutes: ws.blocks.filter((b) => b.kind === kind && b.status === "done" && days.has(b.date)).reduce((sum, b) => sum + b.dur_min, 0) }))
    .filter((x) => x.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
  const kindTotal = byKind.reduce((sum, x) => sum + x.minutes, 0) || 1;

  const exportCsv = () => {
    const all = weeklySeries(ws, 12, ws.profile.week_start);
    download(
      `shipdeck-report-${today()}.csv`,
      toCsv([
        ["Week of", "Focus done (h)", "Focus planned (h)", "Meetings (h)", "Tasks shipped", "On time %"],
        ...all.map((w) => [w.start, w.focusDone.toFixed(1), w.focusPlanned.toFixed(1), w.meetings.toFixed(1), w.shipped, w.onTime]),
        [],
        ["Project", "Stage", "Focus done (h)", "Focus planned (h)", "Tasks shipped"],
        ...byProject.map((x) => [x.p.name, STAGES[x.p.stage], (x.done / 60).toFixed(1), (x.planned / 60).toFixed(1), x.shipped]),
      ]),
      "text/csv",
    );
    notify("Report exported");
  };

  return (
    <>
      <PageHeader title="Reports" sub="How your time turns into shipped work.">
        <Button icon="download" onClick={exportCsv}>
          Export CSV
        </Button>
        <Button variant="primary" icon="doc" onClick={writeWeek}>
          Write weekly review
        </Button>
      </PageHeader>
      <Toolbar
        end={
          <Segmented
            label="Range"
            value={weeks}
            onChange={setWeeks}
            options={[
              { value: "6", label: "6 weeks" },
              { value: "12", label: "12 weeks" },
            ]}
          />
        }
      >
        <Segmented label="Figure" value={metric} onChange={setMetric} options={(Object.keys(METRICS) as Metric[]).map((id) => ({ value: id, label: METRICS[id].label }))} />
      </Toolbar>

      <div className={styles.stats}>
        <Card dark className={styles.stat}>
          <span>{metric === "onTime" ? "On time overall" : `Total ${m.label.toLowerCase()}`}</span>
          <p className={styles.value}>{show(total)}</p>
          <p className={styles.note}>
            {metric === "onTime"
              ? dueShipped
                ? `${onTimeCount} of ${dueShipped} due tasks, last ${weeks} weeks`
                : `No tasks with a due date shipped in ${weeks} weeks`
              : `Last ${weeks} weeks`}
          </p>
        </Card>
        <Card className={styles.stat}>
          <span>Best week</span>
          <p className={styles.value}>{best ? m.format(m.read(best)!) : "None yet"}</p>
          <p className={styles.note}>{best ? `Week of ${best.label}` : "Nothing to compare yet"}</p>
        </Card>
        <Card className={styles.stat}>
          <span>This week so far</span>
          <p className={styles.value}>{show(current)}</p>
          {delta !== null ? (
            <p className={`${styles.note} ${delta * (m.higherIsBetter ? 1 : -1) >= 0 ? styles.good : styles.bad}`}>
              {delta >= 0 ? "▲" : "▼"} {m.format(Math.abs(delta))} on last week
            </p>
          ) : (
            <p className={styles.note}>{metric === "focus" ? `Goal ${ws.profile.focus_goal_hours}h` : "Updates as you go"}</p>
          )}
        </Card>
        <Card className={styles.stat}>
          <span>Weekly average</span>
          <p className={styles.value}>{show(average)}</p>
          <p className={styles.note}>{metric === "onTime" ? `${known.length} of ${weeks} weeks had due tasks` : `Over ${weeks} weeks`}</p>
        </Card>
      </div>

      <div className={styles.grid}>
        <Card className={styles.span8} aria-label={m.label}>
          <CardHeader title={m.label} sub={m.note} />
          <AreaChart
            labels={series.map((w) => w.label)}
            series={
              metric === "focus"
                ? [
                    { name: "Done", values },
                    { name: "Planned", values: series.map((w) => w.focusPlanned), dashed: true },
                  ]
                : [{ name: m.label, values }]
            }
            format={m.format}
            unit={m.unit}
          />
        </Card>
        <Card className={styles.span4} aria-label="By week">
          <CardHeader title="By week" sub="Hover or focus a bar to read it" />
          <Bars labels={series.map((w) => w.label.split(" ")[0])} names={series.map((w) => `Week of ${w.label}`)} values={values} format={m.format} highlight={series.length - 1} />
        </Card>

        <Card className={styles.span8} aria-label="Time by project">
          <CardHeader title="Time by project" sub={`Focus done against planned, last ${weeks} weeks`} />
          {byProject.length === 0 ? (
            <Note>Link blocks to a project to see where your time goes.</Note>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Stage</th>
                  <th>Focus done</th>
                  <th>Follow-through</th>
                  <th>Shipped</th>
                </tr>
              </thead>
              <tbody>
                {byProject.map(({ p, done, planned, shipped }) => {
                  const ratio = planned ? done / planned : 0;
                  return (
                    <tr key={p.id}>
                      <td>
                        <b>{p.name}</b>
                      </td>
                      <td>{STAGES[p.stage]}</td>
                      <td>
                        <span className={styles.barCell}>
                          <Meter value={done} max={mostDone} />
                          {formatHours(done)}
                        </span>
                      </td>
                      <td>
                        <span className={styles.barCell}>
                          <Meter value={done} max={planned || 1} tone={ratio < 0.6 ? "bad" : ratio < 0.8 ? "warn" : undefined} />
                          <span className={ratio < 0.6 ? styles.bad : undefined}>{Math.round(ratio * 100)}%</span>
                        </span>
                      </td>
                      <td>{shipped}</td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
          <Note>Follow-through below 60% shows red: you planned the time but didn&apos;t finish it.</Note>
        </Card>
        <Card dark className={styles.span4} aria-label="Where the time went">
          <CardHeader title="Where the time went" sub="Finished blocks by kind" />
          {byKind.length === 0 ? (
            <Note>Mark blocks done to fill this in.</Note>
          ) : (
            <ul className={styles.kinds}>
              {byKind.map((x) => (
                <li key={x.kind}>
                  <span>{BLOCK_KIND[x.kind]}</span>
                  <b>{formatHours(x.minutes)}</b>
                  <Meter value={x.minutes} max={kindTotal} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <EstimatesCard className={styles.span7} />
        <InterruptionsCard weeks={count} className={styles.span5} />
        <Card className={styles.span12} aria-label="Activity">
          <CardHeader title="Activity" sub="Each square is a day: focus hours plus shipped tasks" />
          <Heatmap weeks={26} />
        </Card>
      </div>
    </>
  );
}
