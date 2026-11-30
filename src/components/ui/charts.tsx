"use client";

import { useState } from "react";
import styles from "./charts.module.css";

/** A tiny line of values, for trends next to a number. */
export function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const points = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 100},${28 - ((v - min) / (max - min || 1)) * 24 + 2}`);
  return (
    <svg className={styles.spark} viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Rounds up to 1, 2, 2.5 or 5 times a power of ten, so axes land on readable numbers. */
export function niceCeil(value: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(value, 1e-9)));
  const n = value / power;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * power;
}

type Series = { name: string; values: (number | null)[]; dashed?: boolean };
type Point = { i: number; v: number };

const W = 600;
const H = 200;

/** Unbroken stretches of values, so gaps (null) leave a break in the line. */
const runsOf = (values: (number | null)[]) =>
  values.reduce<Point[][]>((runs, v, i) => {
    if (v === null) return runs;
    const last = runs.at(-1);
    if (last && last.at(-1)!.i === i - 1) last.push({ i, v });
    else runs.push([{ i, v }]);
    return runs;
  }, []);

/** A smooth line chart with a filled first series, a hover readout, and the numbers in a hidden table for screen readers. */
export function AreaChart({
  labels,
  series,
  format = String,
  unit = "",
  height = 240,
}: {
  labels: string[];
  series: Series[];
  format?: (v: number) => string;
  unit?: string;
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const step = Math.max(1, niceCeil(Math.max(1, ...series.flatMap((s) => s.values.filter((v): v is number => v !== null))) / 4));
  const top = step * 4;
  const n = Math.max(1, labels.length - 1);
  const x = (i: number) => (i / n) * W;
  const y = (v: number) => H - (v / top) * H;
  const curve = (run: Point[]) =>
    run.reduce(
      (d, p, k) => (k ? `${d} C ${(x(run[k - 1].i) + x(p.i)) / 2} ${y(run[k - 1].v)}, ${(x(run[k - 1].i) + x(p.i)) / 2} ${y(p.v)}, ${x(p.i)} ${y(p.v)}` : `M ${x(p.i)} ${y(p.v)}`),
      "",
    );
  const every = Math.ceil(labels.length / 6);
  const show = (v: number | null) => (v === null ? "No data" : format(v));

  return (
    <figure className={styles.area} style={{ height }}>
      <div className={styles.yAxis} aria-hidden="true">
        {[4, 3, 2, 1, 0].map((t) => (
          <span key={t}>
            {Math.round(step * t)}
            {unit}
          </span>
        ))}
      </div>
      <div
        className={styles.plot}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHover(Math.max(0, Math.min(labels.length - 1, Math.round(((e.clientX - r.left) / r.width) * n))));
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((t) => (
            <line key={t} x1="0" x2={W} y1={y(step * t)} y2={y(step * t)} className={styles.gridLine} vectorEffect="non-scaling-stroke" />
          ))}
          {series[0] &&
            runsOf(series[0].values).map((run) => <path key={run[0].i} className={styles.fill} d={`${curve(run)} L ${x(run.at(-1)!.i)} ${H} L ${x(run[0].i)} ${H} Z`} />)}
          {series.map((s) =>
            runsOf(s.values).map((run) => (
              <path key={`${s.name}-${run[0].i}`} className={styles.line} data-dashed={s.dashed || undefined} d={curve(run)} vectorEffect="non-scaling-stroke" />
            )),
          )}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} className={styles.cursor} vectorEffect="non-scaling-stroke" />}
        </svg>
        {hover !== null && (
          <>
            {series.map((s) => {
              const v = s.values[hover];
              return v === null ? null : (
                <i key={s.name} className={styles.dot} data-dashed={s.dashed || undefined} style={{ left: `${(hover / n) * 100}%`, top: `${(y(v) / H) * 100}%` }} />
              );
            })}
            <div className={styles.tip} data-left={hover > n / 2 || undefined} style={{ left: `${(hover / n) * 100}%` }}>
              <b>{labels[hover]}</b>
              {series.map((s) => (
                <span key={s.name}>
                  {s.name} <strong>{show(s.values[hover])}</strong>
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <div className={styles.xAxis} aria-hidden="true">
        {labels.map((label, i) =>
          i === labels.length - 1 || (i % every === 0 && labels.length - 1 - i > every / 2) ? (
            <span key={i} style={{ left: `${(i / n) * 100}%` }}>
              {label}
            </span>
          ) : null,
        )}
      </div>
      <table className="sr-only">
        <caption>Chart data</caption>
        <thead>
          <tr>
            <th>Period</th>
            {series.map((s) => (
              <th key={s.name}>{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => (
            <tr key={i}>
              <td>{label}</td>
              {series.map((s) => (
                <td key={s.name}>{show(s.values[i])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Vertical bars with a readable value on hover or focus. */
export function Bars({
  labels,
  values,
  names,
  format = String,
  highlight,
  height = 220,
}: {
  labels: string[];
  values: (number | null)[];
  names?: string[];
  format?: (v: number) => string;
  highlight?: number;
  height?: number;
}) {
  const top = niceCeil(Math.max(1, ...values.map((v) => v ?? 0)));
  return (
    <div className={styles.bars} style={{ height }}>
      {values.map((v, i) => (
        <div key={i} className={styles.bar} data-on={i === highlight || undefined}>
          <div className={styles.slot}>
            <button
              type="button"
              className={styles.barFill}
              style={{ height: `${v === null ? 1.5 : Math.max(1.5, (v / top) * 100)}%` }}
              aria-label={`${names?.[i] ?? labels[i]}: ${v === null ? "no data" : format(v)}`}
            >
              <span className={styles.barTip}>{v === null ? "No data" : format(v)}</span>
            </button>
          </div>
          <span className={styles.barLabel}>{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}
