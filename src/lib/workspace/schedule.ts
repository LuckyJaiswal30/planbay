import type { Block } from "./types";

export type DayBounds = { start: number; end: number };

const end = (b: Pick<Block, "start_min" | "dur_min">) => b.start_min + b.dur_min;

export const snap = (minutes: number, step = 15) => Math.round(minutes / step) * step;

/**
 * Makes room after moving or resizing `moved` on its day. If it landed inside an earlier block it slides
 * to that block's end; then every later block it now overlaps, and every block set to follow one that
 * moved, is pushed later in a chain. Finished blocks stay put and nothing leaves the planner's day.
 * Mutates the blocks in place (call it on a draft) and returns the ones it pushed.
 */
export function settle(blocks: Block[], moved: Block, day: DayBounds): Block[] {
  const others = blocks.filter((b) => b.date === moved.date && b.id !== moved.id && b.status !== "skipped");

  for (let tries = 0; tries < others.length; tries++) {
    const under = others.find((b) => b.start_min < moved.start_min && end(b) > moved.start_min);
    if (!under) break;
    moved.start_min = end(under);
  }
  moved.start_min = Math.max(day.start, Math.min(moved.start_min, day.end - moved.dur_min));

  const pushed = new Set<Block>();
  const queue = [moved];
  while (queue.length) {
    const current = queue.shift()!;
    for (const b of others) {
      if (b === current || b.status === "done") continue;
      const follows = b.after_id === current.id;
      const overlaps = b.start_min >= current.start_min && b.start_min < end(current);
      if (!(follows || overlaps) || b.start_min >= end(current)) continue;
      const target = Math.min(end(current), day.end - b.dur_min);
      if (target === b.start_min) continue;
      b.start_min = target;
      pushed.add(b);
      queue.push(b);
    }
  }
  return [...pushed];
}

/** Splits overlapping items into side-by-side lanes. Each item gets its lane and how many lanes its cluster needs. */
export function layoutLanes<T extends { start_min: number; dur_min: number }>(items: T[]) {
  const sorted = items.toSorted((a, b) => a.start_min - b.start_min || b.dur_min - a.dur_min);
  const placed: { item: T; lane: number; lanes: number }[] = [];
  let cluster: { item: T; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const close = () => {
    placed.push(...cluster.map((c) => ({ ...c, lanes: laneEnds.length })));
    cluster = [];
    laneEnds = [];
  };

  for (const item of sorted) {
    if (cluster.length && item.start_min >= clusterEnd) close();
    let lane = laneEnds.findIndex((e) => e <= item.start_min);
    if (lane < 0) lane = laneEnds.push(0) - 1;
    laneEnds[lane] = end(item);
    clusterEnd = cluster.length ? Math.max(clusterEnd, end(item)) : end(item);
    cluster.push({ item, lane });
  }
  close();
  return placed;
}

/** Minutes booked on a day, leaving out breaks and skipped blocks. */
export const bookedMinutes = (blocks: Block[]) => blocks.filter((b) => b.status !== "skipped" && b.kind !== "break").reduce((sum, b) => sum + b.dur_min, 0);

export const blocksOn = (blocks: Block[], date: string) => blocks.filter((b) => b.date === date).sort((a, b) => a.start_min - b.start_min);

/** The block happening right now, if any. Breaks and skipped blocks don't count. */
export const blockAt = (blocks: Block[], date: string, minute: number) =>
  blocksOn(blocks, date).find((b) => b.status !== "skipped" && b.kind !== "break" && b.start_min <= minute && minute < end(b));
