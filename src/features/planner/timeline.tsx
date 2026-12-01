"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { formatDate, formatDuration, formatTime } from "@/lib/dates";
import { byId } from "@/lib/workspace/queries";
import { bookedMinutes, layoutLanes, settle, snap } from "@/lib/workspace/schedule";
import { BLOCK_KIND, BLOCK_STATUS, type Block } from "@/lib/workspace/types";
import styles from "./timeline.module.css";
import { useNow } from "./use-now";

const ROW = 64;
const PAD = 8;
const ZOOMS = [1, 1.5, 2, 3, 4];
const ZOOM_KEY = "shipdeck:timeline-zoom";

type Drag = {
  id: string;
  mode: "move" | "resize";
  x0: number;
  y0: number;
  start0: number;
  dur0: number;
  row0: number;
  perMinute: number;
  start: number;
  dur: number;
  row: number;
  moved: boolean;
};
type Hint = { id: string; x: number; y: number; below: boolean };

function readZoom() {
  try {
    const value = Number(localStorage.getItem(ZOOM_KEY));
    return ZOOMS.includes(value) ? value : 1;
  } catch {
    return 1;
  }
}

/**
 * Days as rows and the planner's hours as columns. Drag a block to move it (across days too), drag its
 * right edge to resize it, or use the arrow keys (Shift changes the length). Later blocks make room, and
 * blocks set to follow another move with it. Double-click empty space to add a block there.
 */
export function Timeline({ dates, dim, label = "Week" }: { dates: string[]; dim?: (b: Block) => boolean; label?: string }) {
  const { ws, update } = useWorkspace();
  const { open } = usePanels();
  const { day_start: dayStart, day_end: dayEnd } = ws.profile;
  const span = dayEnd - dayStart;
  const now = useNow();
  const [zoom, setZoom] = useState(readZoom);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [nudged, setNudged] = useState<string[]>([]);
  const [hint, setHint] = useState<Hint | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const pct = (minute: number) => ((minute - dayStart) / span) * 100;
  const nowVisible = now.minute > dayStart && now.minute < dayEnd;

  const centerOnNow = useEffectEvent(() => {
    const el = scroller.current;
    const hours = el?.querySelector<HTMLElement>(`.${styles.hours}`);
    if (!el || !hours) return;
    const focus = nowVisible ? now.minute : dayStart + span / 2;
    el.scrollTo({ left: Math.max(0, hours.offsetLeft + (hours.offsetWidth * (focus - dayStart)) / span - el.clientWidth / 2) });
  });

  useEffect(() => {
    try {
      localStorage.setItem(ZOOM_KEY, String(zoom));
    } catch {}
    centerOnNow();
  }, [zoom]);

  useEffect(() => {
    const el = scroller.current;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + (e.deltaY > 0 ? -1 : 1)))]);
    };
    el?.addEventListener("wheel", onWheel, { passive: false });
    return () => el?.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    if (focusId) document.querySelector<HTMLElement>(`[data-block="${focusId}"]`)?.focus();
  }, [focusId, ws.blocks]);

  const commit = (id: string, patch: Partial<Block>, verb: "move" | "resize") => {
    let pushed: string[] = [];
    update(
      (d) => {
        const b = d.blocks.find((x) => x.id === id);
        if (!b) return;
        Object.assign(b, patch);
        pushed = settle(d.blocks, b, { start: dayStart, end: dayEnd }).map((x) => x.id);
        const extra = pushed.length ? `, ${pushed.length} later ${pushed.length === 1 ? "block" : "blocks"} moved` : "";
        return verb === "move"
          ? `${b.title} moved to ${formatDate(b.date, { weekday: "short" })} ${formatTime(b.start_min)}${extra}`
          : `${b.title} now ends at ${formatTime(b.start_min + b.dur_min)}${extra}`;
      },
      { undo: true },
    );
    setNudged(pushed);
    setTimeout(() => setNudged([]), 1000);
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>, b: Block, mode: Drag["mode"], row: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const track = e.currentTarget.closest(`.${styles.track}`)!.getBoundingClientRect();
    dragRef.current = {
      id: b.id,
      mode,
      x0: e.clientX,
      y0: e.clientY,
      start0: b.start_min,
      dur0: b.dur_min,
      row0: row,
      perMinute: track.width / span,
      start: b.start_min,
      dur: b.dur_min,
      row,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    const delta = snap(dx / d.perMinute);
    const next =
      d.mode === "move"
        ? { ...d, moved: true, start: Math.max(dayStart, Math.min(dayEnd - d.dur0, d.start0 + delta)), row: Math.max(0, Math.min(dates.length - 1, d.row0 + Math.round(dy / ROW))) }
        : { ...d, moved: true, dur: Math.max(15, Math.min(dayEnd - d.start0, d.dur0 + delta)) };
    dragRef.current = next;
    setDrag(next);
    setHint(null);
  };

  const onPointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d) return;
    if (!d.moved) return open({ type: "block", id: d.id });
    if (d.mode === "move" && (d.start !== d.start0 || d.row !== d.row0)) commit(d.id, { start_min: d.start, date: dates[d.row] }, "move");
    if (d.mode === "resize" && d.dur !== d.dur0) commit(d.id, { dur_min: d.dur }, "resize");
  };

  const onKeyDown = (e: KeyboardEvent, b: Block, row: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return open({ type: "block", id: b.id });
    }
    const step = ({ ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!step) return;
    e.preventDefault();
    setFocusId(b.id);
    const [minutes, rows] = step;
    if (e.shiftKey && !rows) {
      const dur = Math.max(15, Math.min(dayEnd - b.start_min, b.dur_min + minutes));
      if (dur !== b.dur_min) commit(b.id, { dur_min: dur }, "resize");
      return;
    }
    const target = Math.max(0, Math.min(dates.length - 1, row + rows));
    const start = Math.max(dayStart, Math.min(dayEnd - b.dur_min, b.start_min + minutes));
    if (target !== row || start !== b.start_min) commit(b.id, { start_min: start, date: dates[target] }, "move");
  };

  const addAt = (e: React.MouseEvent<HTMLDivElement>, date: string) => {
    if ((e.target as HTMLElement).closest("[data-block]")) return;
    const r = e.currentTarget.getBoundingClientRect();
    const start = Math.max(dayStart, Math.min(dayEnd - 60, snap(dayStart + ((e.clientX - r.left) / r.width) * span, 30)));
    open({ type: "block", draft: { date, start_min: start, dur_min: 60 } });
  };

  const showHint = (el: HTMLElement, id: string) => {
    const r = el.getBoundingClientRect();
    const below = r.top < 140;
    setHint({ id, x: Math.min(Math.max(r.left + r.width / 2, 130), innerWidth - 130), y: below ? r.bottom : r.top, below });
  };
  const hinted = hint && !drag ? byId(ws.blocks, hint.id) : undefined;

  const hours = [];
  const every = span > 12 * 60 ? 2 : 1;
  for (let h = Math.ceil(dayStart / 60); h * 60 < dayEnd; h++) if (h * 60 > dayStart && h % every === 0) hours.push(h);
  const showNow = dates.includes(now.date) && nowVisible;
  const zoomStep = (dir: 1 | -1) => setZoom((z) => ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + dir))]);

  return (
    <div className={styles.scroll} ref={scroller} onScroll={() => setHint(null)}>
      <div className={styles.grid} role="grid" aria-label={label} style={{ ["--hours" as string]: span / 60, ["--zoom" as string]: zoom }}>
        <div className={styles.head} role="row">
          <div className={styles.zoom} role="columnheader" aria-label="Zoom">
            <button type="button" onClick={() => zoomStep(-1)} disabled={zoom === ZOOMS[0]} aria-label="Zoom out">
              <Icon name="minus" size={14} />
            </button>
            <button type="button" onClick={() => setZoom(1)} disabled={zoom === 1} aria-label="Fit the whole day">
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" onClick={() => zoomStep(1)} disabled={zoom === ZOOMS.at(-1)} aria-label="Zoom in">
              <Icon name="plus" size={14} />
            </button>
          </div>
          <div className={styles.hours} aria-hidden="true">
            {hours.map((h) => (
              <span key={h} style={{ left: `${pct(h * 60)}%` }} hidden={showNow && Math.abs(h * 60 - now.minute) < 30 / zoom}>
                {formatTime(h * 60)}
              </span>
            ))}
            {showNow && (
              <span className={styles.nowLabel} style={{ left: `${pct(now.minute)}%` }}>
                {formatTime(now.minute)}
              </span>
            )}
          </div>
        </div>

        {dates.map((date, row) => {
          const items = ws.blocks.filter((b) => b.date === date && b.start_min + b.dur_min > dayStart && b.start_min < dayEnd);
          const lanes = layoutLanes(items);
          const isToday = date === now.date;
          const booked = bookedMinutes(items);
          return (
            <div key={date} className={styles.row} role="row" data-today={isToday || undefined} data-target={(drag && drag.row === row && drag.row !== drag.row0) || undefined}>
              <div className={styles.day} role="rowheader">
                <b>{isToday ? "Today" : formatDate(date, { weekday: "short" })}</b>
                <small>
                  {formatDate(date, { day: "numeric", month: "short" })}
                  {booked > 0 && `, ${formatDuration(booked)}`}
                </small>
              </div>
              <div
                className={styles.track}
                role="gridcell"
                aria-label={`${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}. Double-click empty space to add a block.`}
                onDoubleClick={(e) => addAt(e, date)}
              >
                {isToday && nowVisible && <span className={styles.now} style={{ left: `${pct(now.minute)}%` }} aria-hidden="true" />}
                <Links lanes={lanes} pct={pct} />
                {lanes.map(({ item: b, lane, lanes: count }) => {
                  const dragged = drag?.id === b.id ? drag : null;
                  const start = dragged?.start ?? b.start_min;
                  const dur = dragged?.dur ?? b.dur_min;
                  const project = byId(ws.projects, b.project_id);
                  const height = (ROW - PAD * 2) / count;
                  return (
                    <div
                      key={b.id}
                      role="button"
                      tabIndex={0}
                      data-block={b.id}
                      className={styles.pill}
                      data-kind={b.kind}
                      data-status={b.status}
                      data-past={((isToday ? start + dur <= now.minute : date < now.date) && b.status !== "done") || undefined}
                      data-live={(isToday && start <= now.minute && now.minute < start + dur && b.status !== "skipped") || undefined}
                      data-dim={dim?.(b) || undefined}
                      data-dragging={dragged ? true : undefined}
                      data-nudged={nudged.includes(b.id) || undefined}
                      style={{
                        left: `calc(${pct(start)}% + 2px)`,
                        width: `calc(${(dur / span) * 100}% - 4px)`,
                        top: PAD + lane * height + (dragged ? (dragged.row - row) * ROW : 0),
                        height: height - (count > 1 ? 2 : 0),
                      }}
                      aria-label={`${b.title}, ${BLOCK_KIND[b.kind]}, ${BLOCK_STATUS[b.status]}, ${formatTime(start)} to ${formatTime(start + dur)}${project ? `, ${project.name}` : ""}. Arrow keys move it, Shift and arrows change its length, Enter opens it.`}
                      onPointerEnter={(e) => showHint(e.currentTarget, b.id)}
                      onPointerLeave={() => setHint(null)}
                      onFocus={(e) => showHint(e.currentTarget, b.id)}
                      onBlur={() => setHint(null)}
                      onPointerDown={(e) => onPointerDown(e, b, "move", row)}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={onPointerUp}
                      onKeyDown={(e) => onKeyDown(e, b, row)}
                    >
                      <span className={styles.icon} aria-hidden="true">
                        <Icon name={b.status === "done" ? "check" : b.kind} size={14} />
                      </span>
                      <span className={styles.text}>
                        <b>{withCode(b.title)}</b>
                        {count === 1 && (
                          <small>
                            {formatTime(start)}–{formatTime(start + dur)}
                          </small>
                        )}
                      </span>
                      <span
                        className={styles.resize}
                        aria-hidden="true"
                        onPointerDown={(e) => onPointerDown(e, b, "resize", row)}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={onPointerUp}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {hinted &&
        hint &&
        createPortal(
          <div className={styles.hint} role="tooltip" data-below={hint.below || undefined} style={{ left: hint.x, top: hint.y }}>
            <b>{hinted.title}</b>
            <span>
              {formatTime(hinted.start_min)}–{formatTime(hinted.start_min + hinted.dur_min)}, {formatDuration(hinted.dur_min)}
            </span>
            <small>
              {BLOCK_KIND[hinted.kind]}, {BLOCK_STATUS[hinted.status].toLowerCase()}
              {byId(ws.projects, hinted.project_id) && `, ${byId(ws.projects, hinted.project_id)!.name}`}
            </small>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** Arrows from a block to the blocks set to follow it. */
function Links({ lanes, pct }: { lanes: { item: Block; lane: number; lanes: number }[]; pct: (minute: number) => number }) {
  const marker = useId();
  const at = new Map(lanes.map((l) => [l.item.id, l]));
  const pairs = lanes.flatMap(({ item }) => (item.after_id && at.has(item.after_id) ? [[at.get(item.after_id)!, at.get(item.id)!]] : []));
  if (!pairs.length) return null;
  const y = (l: { lane: number; lanes: number }) => PAD + ((l.lane + 0.5) * (ROW - PAD * 2)) / l.lanes;
  return (
    <svg className={styles.links} aria-hidden="true">
      <defs>
        <marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 8 4 0 8z" />
        </marker>
      </defs>
      {pairs.map(([from, to]) => {
        const x1 = pct(from.item.start_min + from.item.dur_min);
        const x2 = pct(to.item.start_min);
        if (x2 - x1 < 0.6) return null;
        const mid = (x1 + x2) / 2;
        return (
          <g key={to.item.id}>
            <line x1={`${x1}%`} x2={`${mid}%`} y1={y(from)} y2={y(from)} />
            <line x1={`${mid}%`} x2={`${mid}%`} y1={y(from)} y2={y(to)} />
            <line x1={`${mid}%`} x2={`${x2}%`} y1={y(to)} y2={y(to)} markerEnd={`url(#${marker})`} />
          </g>
        );
      })}
    </svg>
  );
}
