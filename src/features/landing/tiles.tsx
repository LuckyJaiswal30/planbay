"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { useMediaQuery } from "@/hooks/use-media-query";
import { formatTime } from "@/lib/dates";
import { settle, snap } from "@/lib/workspace/schedule";
import type { Block } from "@/lib/workspace/types";
import styles from "./tiles.module.css";

/** True while the element is on screen, so demos only animate when someone can see them. */
function useOnScreen<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.35 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, seen];
}

function useTicker(on: boolean, ms: number, tick: () => void) {
  const latest = useRef(tick);
  useEffect(() => {
    latest.current = tick;
  });
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => latest.current(), ms);
    return () => clearInterval(timer);
  }, [on, ms]);
}

function Tile({
  size,
  title,
  body,
  children,
  tileRef,
}: {
  size: "wide" | "narrow" | "half";
  title: ReactNode;
  body: string;
  children: ReactNode;
  tileRef?: RefObject<HTMLElement | null>;
}) {
  return (
    <article ref={tileRef} className={`${styles.tile} ${styles[size]} spot`}>
      <div className={styles.demo}>{children}</div>
      <div>
        <h3>{title}</h3>
        <p>{body}</p>
      </div>
    </article>
  );
}

const DAY = { start: 9 * 60, end: 17 * 60 };
const START: Block[] = [
  { title: "Deep work", start: 9 * 60, dur: 120 },
  { title: "Standup", start: 11 * 60, dur: 30, kind: "meeting" },
  { title: "Review PRs", start: 12 * 60, dur: 60, after: "0" },
  { title: "Refactor", start: 14 * 60, dur: 90 },
].map((b, i) => ({
  id: String(i),
  date: "demo",
  start_min: b.start,
  dur_min: b.dur,
  kind: (b.kind ?? "focus") as Block["kind"],
  title: b.title,
  status: "planned",
  project_id: null,
  task_id: null,
  after_id: b.after ?? null,
  notes: "",
  created_at: "",
}));

/** Drag a block's right edge: the same scheduling rules as the real planner push everything after it. */
function PlannerDemo() {
  const [blocks, setBlocks] = useState(START);
  const [dragging, setDragging] = useState<string | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const span = DAY.end - DAY.start;
  const pct = (m: number) => `${((m - DAY.start) / span) * 100}%`;

  const resize = (e: PointerEvent, id: string) => {
    const rect = track.current!.getBoundingClientRect();
    const block = blocks.find((b) => b.id === id)!;
    const end = snap(DAY.start + ((e.clientX - rect.left) / rect.width) * span);
    const next = structuredClone(blocks);
    const moved = next.find((b) => b.id === id)!;
    moved.dur_min = Math.max(30, Math.min(DAY.end - block.start_min, end - block.start_min));
    settle(next, moved, DAY);
    setBlocks(next);
  };

  return (
    <>
      <div className={styles.track} ref={track}>
        {blocks.map((b) => (
          <span
            key={b.id}
            className={styles.block}
            data-kind={b.kind}
            data-dragging={dragging === b.id || undefined}
            style={{ left: pct(b.start_min), width: `calc(${(b.dur_min / span) * 100}% - 3px)` }}
          >
            <span className={styles.blockTitle}>{b.title}</span>
            <span
              className={styles.handle}
              role="slider"
              tabIndex={0}
              aria-label={`${b.title} ends at ${formatTime(b.start_min + b.dur_min)}`}
              aria-valuenow={b.dur_min}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(b.id);
              }}
              onPointerMove={(e) => dragging === b.id && resize(e, b.id)}
              onPointerUp={() => setDragging(null)}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" ? 15 : e.key === "ArrowLeft" ? -15 : 0;
                if (!step) return;
                e.preventDefault();
                const next = structuredClone(blocks);
                const moved = next.find((x) => x.id === b.id)!;
                moved.dur_min = Math.max(30, Math.min(DAY.end - moved.start_min, moved.dur_min + step));
                settle(next, moved, DAY);
                setBlocks(next);
              }}
            />
          </span>
        ))}
      </div>
      <div className={styles.hours} aria-hidden="true">
        {[9, 11, 13, 15, 17].map((h) => (
          <span key={h}>{formatTime(h * 60)}</span>
        ))}
      </div>
      <p className={styles.hint}>Drag the end of Deep work. Review PRs follows it, and the rest make room.</p>
    </>
  );
}

const RESULTS: { icon: IconName; label: string; kind: string }[] = [
  { icon: "tasks", label: "API-12 Idempotency keys", kind: "Task" },
  { icon: "projects", label: "Payments API", kind: "Project" },
  { icon: "doc", label: "API checklist", kind: "Note" },
  { icon: "planner", label: "Plan a focus block", kind: "Action" },
  { icon: "reports", label: "Weekly review", kind: "Report" },
  { icon: "focus", label: "Focus this week", kind: "Report" },
];
const QUERIES = ["api", "review", "focus"];

function Palette() {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [ref, seen] = useOnScreen<HTMLElement>();
  const [typing, setTyping] = useState({ word: 0, chars: 3, dir: 1, hold: 0 });
  useTicker(seen && !still, 110, () =>
    setTyping((t) => {
      if (t.hold) return { ...t, hold: t.hold - 1 };
      if (t.dir === 1 && t.chars >= QUERIES[t.word].length) return { ...t, dir: -1, hold: 14 };
      if (t.dir === -1 && t.chars <= 0) return { word: (t.word + 1) % QUERIES.length, chars: 0, dir: 1, hold: 3 };
      return { ...t, chars: t.chars + t.dir };
    }),
  );
  const query = QUERIES[typing.word].slice(0, typing.chars);
  const hits = RESULTS.filter((r) => r.label.toLowerCase().includes(query)).slice(0, 4);
  const mark = (label: string) => {
    const at = query ? label.toLowerCase().indexOf(query) : -1;
    return at < 0 ? (
      label
    ) : (
      <>
        {label.slice(0, at)}
        <mark>{label.slice(at, at + query.length)}</mark>
        {label.slice(at + query.length)}
      </>
    );
  };
  return (
    <Tile
      size="narrow"
      tileRef={ref}
      title={
        <>
          Find anything with <span className={styles.sym}>⌘</span>K
        </>
      }
      body="Tasks by key, projects, notes, people and actions, from one box."
    >
      <div className={styles.palette} aria-hidden="true">
        <div className={styles.query}>
          <Icon name="search" size={15} />
          <span>
            {query}
            <i className={styles.caret} />
          </span>
          {!query && <em>Search or run a command</em>}
        </div>
        <ul className={styles.results}>
          {hits.map((r) => (
            <li key={r.label}>
              <Icon name={r.icon} size={14} />
              <span>{mark(r.label)}</span>
              <small>{r.kind}</small>
            </li>
          ))}
        </ul>
      </div>
    </Tile>
  );
}

const PR = ["", "PR #42 opened", "PR #42 merged"];

function GithubBoard() {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [ref, seen] = useOnScreen<HTMLElement>();
  const [stage, setStage] = useState(0);
  useTicker(seen && !still, 1700, () => setStage((s) => (s + 1) % 3));
  const now = still ? 2 : stage;
  return (
    <Tile size="half" tileRef={ref} title="GitHub moves your cards" body="Mention API-12 in a pull request. Opened moves it to Review, merged moves it to Done.">
      <div className={styles.board} aria-hidden="true">
        {["In progress", "Review", "Done"].map((c) => (
          <div key={c}>{c}</div>
        ))}
        <span className={styles.card} style={{ "--col": now } as CSSProperties}>
          <small>API-12</small>
          Idempotency keys
        </span>
        <span className={styles.prChip}>
          <Icon name="repo" size={13} />
          {PR[now] || "Waiting for a pull request"}
        </span>
      </div>
    </Tile>
  );
}

const FOCUS_GOAL = 25;
const WEEKS_OF_FOCUS = [46, 62, 38, 70, 58, 84, 66, 74, 52, 88, 61, 92];

function Focus() {
  const [ref, seen] = useOnScreen<HTMLElement>();
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [hours, setHours] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (still) return void requestAnimationFrame(() => setHours(19.5));
    let frame = 0;
    const started = performance.now();
    const run = (now: number) => {
      const t = Math.min(1, (now - started) / 1400);
      setHours(19.5 * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [seen, still]);
  return (
    <Tile size="half" tileRef={ref} title="Know where the week went" body="Focus hours, what shipped and how often you hit your dates, over 6 or 12 weeks.">
      <div aria-hidden="true">
        <b className={styles.big}>{hours.toFixed(1)}h</b>
        <p>focus this week, {Math.round((hours / FOCUS_GOAL) * 100)}% of your goal</p>
        <div className={styles.bars}>
          {WEEKS_OF_FOCUS.map((h, i) => (
            <i key={i} style={{ "--h": `${h}%` } as CSSProperties} />
          ))}
        </div>
      </div>
    </Tile>
  );
}

const NOTES: { icon: IconName; text: string }[] = [
  { icon: "refresh", text: "Write docs moved to tomorrow" },
  { icon: "pause", text: "Interruption logged: 25 min" },
  { icon: "clock", text: "New estimates adjusted 1.4×" },
  { icon: "doc", text: "Weekly review drafted" },
];

function Automations() {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [ref, seen] = useOnScreen<HTMLElement>();
  const [count, setCount] = useState(1);
  useTicker(seen && !still, 1800, () => setCount((c) => (c > NOTES.length ? 1 : c + 1)));
  return (
    <Tile size="narrow" tileRef={ref} title="It does the dull parts" body="Rollover, interruptions, honest estimates and the Friday review happen on their own.">
      <ol className={styles.toasts} aria-hidden="true">
        {NOTES.slice(0, still ? 3 : Math.min(count, NOTES.length))
          .toReversed()
          .map((n) => (
            <li key={n.text}>
              <Icon name={n.icon} size={14} />
              {n.text}
            </li>
          ))}
      </ol>
    </Tile>
  );
}

const NEXT_STEP = "Next: reuse the stored response when the key repeats.";

function Resume() {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [ref, seen] = useOnScreen<HTMLElement>();
  const [chars, setChars] = useState(0);
  useTicker(seen && !still, 55, () => setChars((c) => (c >= NEXT_STEP.length + 40 ? 0 : c + 1)));
  return (
    <Tile size="half" tileRef={ref} title="Pick up where you left off" body="Leave a one-line note when you stop. It's the first thing you see when you come back.">
      <div className={styles.resume} aria-hidden="true">
        <span>
          <Icon name="pin" size={14} /> Where you left off
        </span>
        <b>Idempotency keys</b>
        <small>API-12, paused Tuesday at 17:40</small>
        <p>
          {still ? NEXT_STEP : NEXT_STEP.slice(0, chars)}
          <i className={styles.caret} />
        </p>
      </div>
    </Tile>
  );
}

const ESTIMATES = [
  { key: "API-19", guess: 2, took: 3 },
  { key: "APP-12", guess: 3, took: 4 },
  { key: "SITE-7", guess: 1.5, took: 2 },
];

function Estimates() {
  return (
    <Tile size="half" title="Honest estimates" body="Shipdeck learns how long your tasks really take and corrects new estimates to match.">
      <div className={styles.estimates} aria-hidden="true">
        {ESTIMATES.map((e) => (
          <div key={e.key} className={styles.estimate}>
            <small>{e.key}</small>
            <span className={styles.estimateTrack}>
              <i style={{ "--w": `${(e.took / 4.5) * 100}%` } as CSSProperties} />
              <i style={{ "--w": `${(e.guess / 4.5) * 100}%` } as CSSProperties} />
            </span>
            <span>
              {e.guess}h <span className={styles.sym}>→</span> {e.took}h
            </span>
          </div>
        ))}
      </div>
    </Tile>
  );
}

const level = (w: number, d: number) => {
  const n = Math.sin(w * 12.9898 + d * 78.233) * 43758.5453;
  const r = n - Math.floor(n);
  if (d > 4) return r > 0.8 ? 1 : 0;
  return r > 0.72 ? 3 : r > 0.4 ? 2 : r > 0.15 ? 1 : 0;
};

function Streak() {
  return (
    <Tile size="wide" title="A streak that counts real work" body="Every day with a finished focus block or a shipped task counts. The grid shows each day you showed up.">
      <div className={styles.streak} aria-hidden="true">
        {Array.from({ length: 26 }, (_, w) => (
          <div key={w}>
            {Array.from({ length: 7 }, (_, d) => (
              <i key={d} data-l={level(w, d)} />
            ))}
          </div>
        ))}
      </div>
    </Tile>
  );
}

/** The features grid. Every tile is a small working piece of Shipdeck. */
export function FeatureTiles() {
  return (
    <div className={styles.bento}>
      <Tile size="wide" title="A planner that makes room" body="Drag the end of any block. Everything after it on that day moves to fit, and finished work stays put.">
        <PlannerDemo />
      </Tile>
      <Palette />
      <GithubBoard />
      <Focus />
      <Automations />
      <Streak />
      <Resume />
      <Estimates />
    </div>
  );
}
