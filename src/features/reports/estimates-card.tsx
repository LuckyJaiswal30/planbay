"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { Note, Table } from "@/components/ui/layout";
import { useWorkspace } from "@/features/workspace/store";
import { formatDuration } from "@/lib/dates";
import { counted } from "@/lib/names";
import { CALIBRATION_WEEKS, calibration, describeFactor } from "@/lib/workspace/insights";
import { taskKey } from "@/lib/workspace/queries";
import styles from "./reports.module.css";

/** How long work really takes compared with its estimates, and the tasks furthest off. */
export function EstimatesCard({ className }: { className?: string }) {
  const { ws } = useWorkspace();
  const { factor, samples, close } = calibration(ws);
  const furthest = samples.toSorted((a, b) => Math.abs(Math.log(b.ratio)) - Math.abs(Math.log(a.ratio))).slice(0, 5);
  return (
    <Card className={className} aria-labelledby="estimates-title">
      <CardHeader id="estimates-title" title="Estimates" sub={`Finished tasks with an estimate and logged time, last ${CALIBRATION_WEEKS} weeks`} />
      {factor === null ? (
        <Note>
          {samples.length ? `${samples.length} of 3 tasks so far. ` : ""}Give tasks an estimate and plan blocks for them. Once 3 are done, Shipdeck shows how long your work really
          takes and plans with that.
        </Note>
      ) : (
        <>
          <p className={styles.value}>{factor}×</p>
          <Note>
            <b>{describeFactor(factor)}.</b> {Math.round(close * 100)}% of {counted(samples.length, "task")} landed within 20% of the estimate. New blocks for tasks use this
            length.
          </Note>
          <Table>
            <thead>
              <tr>
                <th>Furthest off</th>
                <th>Estimate</th>
                <th>Took</th>
                <th>Off by</th>
              </tr>
            </thead>
            <tbody>
              {furthest.map((s) => (
                <tr key={s.task.id}>
                  <td>
                    <code>{taskKey(s.task, ws.projects)}</code> {s.task.title}
                  </td>
                  <td>{formatDuration(s.estimate)}</td>
                  <td>{formatDuration(s.actual)}</td>
                  <td className={s.ratio > 1.25 ? styles.bad : undefined}>
                    {s.ratio >= 1 ? "+" : "−"}
                    {formatDuration(Math.abs(s.actual - s.estimate))}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </Card>
  );
}
