import { addDays, isWeekend } from "@/lib/dates";
import type { Block, Workspace } from "./types";

const MOVABLE = new Set(["focus", "learning", "admin"]);
const LOOK_BACK = 7;
const LOOK_AHEAD = 7;

/** Focus, learning and admin blocks from the last week that never got marked done, oldest first. Blocks for finished tasks don't count. */
export function staleBlocks(ws: Workspace, today: string) {
  const since = addDays(today, -LOOK_BACK);
  const finished = new Set(ws.tasks.filter((t) => t.status === "done").map((t) => t.id));
  return ws.blocks
    .filter((b) => b.date < today && b.date >= since && (b.status === "planned" || b.status === "tentative") && MOVABLE.has(b.kind) && !(b.task_id && finished.has(b.task_id)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_min - b.start_min);
}

type Span = { start: number; end: number };

/** The earliest start at or after `from` where `length` minutes fit before `end`, or null. */
function firstGap(busy: Span[], from: number, end: number, length: number) {
  let cursor = from;
  for (const span of busy.toSorted((a, b) => a.start - b.start)) {
    if (span.end <= cursor) continue;
    if (span.start - cursor >= length) break;
    cursor = Math.max(cursor, span.end);
  }
  return cursor + length <= end ? cursor : null;
}

type Bounds = { today: string; now: number; start: number; end: number };

function busyByDate(blocks: Block[], skip: Set<string> = new Set()) {
  const busy = new Map<string, Span[]>();
  for (const b of blocks) {
    if (skip.has(b.id) || b.status === "skipped") continue;
    busy.set(b.date, [...(busy.get(b.date) ?? []), { start: b.start_min, end: b.start_min + b.dur_min }]);
  }
  return busy;
}

/** The first gap of `length` minutes from `from` (never before now), up to a week ahead, skipping weekends after the first day. */
function findSlot(busy: Map<string, Span[]>, length: number, from: string, { today, now, start, end }: Bounds) {
  const first = from < today ? today : from;
  for (let i = 0; i <= LOOK_AHEAD; i++) {
    const date = addDays(first, i);
    if (i > 0 && isWeekend(date)) continue;
    const at = firstGap(busy.get(date) ?? [], date === today ? Math.max(start, Math.ceil(now / 15) * 15) : start, end, length);
    if (at !== null) return { date, start_min: at };
  }
  return null;
}

/** Where a new block of `length` minutes fits first, starting on `from`. */
export function nextFreeSlot(blocks: Block[], length: number, from: string, bounds: Bounds) {
  return findSlot(busyByDate(blocks), length, from, bounds);
}

/**
 * Finds a new place for each stale block: the first free gap that fits, from now today up to a week
 * ahead, skipping weekends after today. Blocks that fit nowhere come back in `left` and stay where they are.
 */
export function rollOver(blocks: Block[], stale: Block[], bounds: Bounds) {
  const busy = busyByDate(blocks, new Set(stale.map((b) => b.id)));
  const moved: Block[] = [];
  const left: Block[] = [];
  for (const b of stale) {
    const slot = findSlot(busy, b.dur_min, bounds.today, bounds);
    if (!slot) {
      left.push(b);
      continue;
    }
    busy.set(slot.date, [...(busy.get(slot.date) ?? []), { start: slot.start_min, end: slot.start_min + b.dur_min }]);
    moved.push({ ...b, ...slot, after_id: null });
  }
  return { moved, left };
}
