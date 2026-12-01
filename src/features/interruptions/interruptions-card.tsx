"use client";

import { useState } from "react";
import { Meter } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Note } from "@/components/ui/layout";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { formatDuration } from "@/lib/dates";
import { INTERRUPT_REASON, type InterruptReason } from "@/lib/workspace/types";
import styles from "./interruptions.module.css";

/** What interruptions cost over the report's range, why they happen and the hour they happen most. */
const PATTERN_AFTER = 5;

export function InterruptionsCard({ weeks, className }: { weeks: number; className?: string }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const [now] = useState(Date.now);
  const since = new Date(now - weeks * 7 * 86_400_000).toISOString();
  const weekAgo = new Date(now - 7 * 86_400_000).toISOString();
  const list = ws.interruptions.filter((x) => x.at >= since);
  const reasons = (Object.keys(INTERRUPT_REASON) as InterruptReason[])
    .map((reason) => ({ reason, count: list.filter((x) => x.reason === reason).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
  const byHour = new Map<number, number>();
  list.forEach((x) => byHour.set(new Date(x.at).getHours(), (byHour.get(new Date(x.at).getHours()) ?? 0) + 1));
  const busiest = [...byHour].sort((a, b) => b[1] - a[1])[0];
  // A pattern needs a few data points: one interruption at 19:00 says nothing about 19:00.
  const peak = list.length >= PATTERN_AFTER && busiest[1] > 1 ? busiest : undefined;
  const hour = (h: number) => `${String(h % 24).padStart(2, "0")}:00`;

  return (
    <Card dark className={className} aria-labelledby="interruptions-title">
      <CardHeader id="interruptions-title" title="Interruptions" sub={`Logged with I, last ${weeks} weeks`}>
        <Button size="sm" icon="plus" onClick={() => open({ type: "interrupt" })}>
          Log one
        </Button>
      </CardHeader>
      {list.length === 0 ? (
        <Note>Press I when something pulls you away. Shipdeck adds up what interruptions cost you and when they happen.</Note>
      ) : (
        <>
          <div className={styles.stats}>
            <p>
              <b>{list.filter((x) => x.at >= weekAgo).length}</b>
              <small>in the last 7 days</small>
            </p>
            <p>
              <b>{formatDuration(list.reduce((sum, x) => sum + x.minutes, 0))}</b>
              <small>of focus lost in {weeks} weeks</small>
            </p>
          </div>
          <ul className={styles.list}>
            {reasons.map((x) => (
              <li key={x.reason}>
                <span>{INTERRUPT_REASON[x.reason]}</span>
                <b>{x.count}</b>
                <Meter value={x.count} max={list.length} />
              </li>
            ))}
          </ul>
          {peak && (
            <p className={styles.peak}>
              Most happen between {hour(peak[0])} and {hour(peak[0] + 1)}. Try guarding that hour.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
