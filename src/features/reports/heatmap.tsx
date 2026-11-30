"use client";

import { useEffect } from "react";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, formatDate, formatHours, today } from "@/lib/dates";
import { heatmap } from "@/lib/workspace/stats";
import styles from "./heatmap.module.css";

/** Focus hours and shipped tasks per day, one column per week. It loads older time blocks when it needs them. */
export function Heatmap({ weeks = 18 }: { weeks?: number }) {
  const { ws, ensureRange } = useWorkspace();

  useEffect(() => {
    ensureRange({ from: addDays(today(), -(weeks * 7 + 7)), to: today() }).catch(() => {});
  }, [weeks, ensureRange]);

  const grid = heatmap(ws, weeks, ws.profile.week_start);
  const days = grid.flat();
  const minutes = days.reduce((sum, d) => sum + d.minutes, 0);
  const shipped = days.reduce((sum, d) => sum + d.shipped, 0);
  const active = days.filter((d) => d.level > 0).length;

  return (
    <div className={styles.heat}>
      <div className={styles.grid} style={{ ["--weeks" as string]: weeks }}>
        <div className={styles.days} aria-hidden="true">
          <span />
          {grid[0].map((d) => (
            <span key={d.date}>{formatDate(d.date, { weekday: "short" })}</span>
          ))}
        </div>
        {grid.map((week, i) => (
          <div key={week[0].date} className={styles.week}>
            <span className={styles.month} aria-hidden="true">
              {i === 0 || week[0].date.slice(8) <= "07" ? formatDate(week[0].date, { month: "short" }) : ""}
            </span>
            {week.map((d) => (
              <i
                key={d.date}
                className={styles.cell}
                data-level={d.level}
                title={
                  d.level < 0 ? undefined : `${formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })}: ${formatHours(d.minutes)} focus, ${d.shipped} shipped`
                }
              />
            ))}
          </div>
        ))}
      </div>
      <div className={styles.foot}>
        <span>
          <b>{formatHours(minutes)}</b> of focus, <b>{shipped}</b> shipped, <b>{active}</b> active days
        </span>
        <span className={styles.legend} aria-hidden="true">
          Less
          {[0, 1, 2, 3, 4].map((level) => (
            <i key={level} className={styles.cell} data-level={level} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
