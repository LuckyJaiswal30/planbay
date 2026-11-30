import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import styles from "./badges.module.css";

export function Chip({ pressed, onClick, count, children }: { pressed?: boolean; onClick?: () => void; count?: number; children: ReactNode }) {
  return (
    <button type="button" className={styles.chip} aria-pressed={pressed} onClick={onClick}>
      {children}
      {count !== undefined && <em>{count}</em>}
    </button>
  );
}

export type Tone = "solid" | "warn" | "bad" | "ok" | "muted";

export function Tag({ tone, onRemove, children }: { tone?: Tone; onRemove?: () => void; children: ReactNode }) {
  return (
    <span className={cx(styles.tag, tone && styles[tone])}>
      {children}
      {onRemove && (
        <button type="button" aria-label={`Remove ${typeof children === "string" ? children : "tag"}`} onClick={onRemove}>
          ×
        </button>
      )}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className={styles.kbd}>{children}</kbd>;
}

export function Meter({ value, max, tone, label }: { value: number; max: number; tone?: "warn" | "bad"; label?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <span className={cx(styles.meter, tone && styles[tone])} role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
      <i style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Ring({ value, size = 64, label }: { value: number; size?: number; label?: string }) {
  const r = (size - 8) / 2;
  const circumference = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <span className={styles.ring} style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(pct)}%`}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} />
        <circle cx={size / 2} cy={size / 2} r={r} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - pct / 100)} />
      </svg>
      <b aria-hidden="true">
        {Math.round(pct)}
        <small>%</small>
      </b>
    </span>
  );
}
