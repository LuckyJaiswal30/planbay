import { describe, expect, it } from "vitest";
import { blockAt, bookedMinutes, layoutLanes, settle, snap } from "./schedule";
import type { Block } from "./types";

const day = { start: 480, end: 1320 };

const block = (id: string, start_min: number, dur_min: number, fields: Partial<Block> = {}): Block => ({
  id,
  date: "2026-12-01",
  start_min,
  dur_min,
  kind: "focus",
  title: id,
  status: "planned",
  project_id: null,
  task_id: null,
  after_id: null,
  notes: "",
  created_at: "2026-11-01T00:00:00Z",
  ...fields,
});

describe("settle", () => {
  it("pushes the blocks a longer block now overlaps, in a chain", () => {
    const [a, b, c] = [block("a", 540, 60), block("b", 600, 60), block("c", 660, 30)];
    a.dur_min = 90;
    expect(settle([a, b, c], a, day).map((x) => x.id)).toEqual(["b", "c"]);
    expect([b.start_min, c.start_min]).toEqual([630, 690]);
  });

  it("moves a follower even across a gap", () => {
    const [a, b] = [block("a", 540, 60), block("b", 720, 60, { after_id: "a" })];
    a.dur_min = 240;
    settle([a, b], a, day);
    expect(b.start_min).toBe(780);
  });

  it("drops a block after the one it landed in", () => {
    const [a, b] = [block("a", 540, 120), block("b", 600, 30)];
    settle([a, b], b, day);
    expect(b.start_min).toBe(660);
  });

  it("leaves finished blocks, skipped blocks and other days alone", () => {
    const a = block("a", 540, 180);
    const done = block("done", 600, 30, { status: "done" });
    const skipped = block("skip", 610, 30, { status: "skipped" });
    const other = block("other", 600, 30, { date: "2026-12-02" });
    settle([a, done, skipped, other], a, day);
    expect([done.start_min, skipped.start_min, other.start_min]).toEqual([600, 610, 600]);
  });

  it("never pushes a block past the end of the day", () => {
    const [a, b] = [block("a", 1200, 60), block("b", 1260, 60)];
    a.dur_min = 110;
    settle([a, b], a, day);
    expect(b.start_min + b.dur_min).toBe(day.end);
  });
});

describe("lanes and totals", () => {
  it("puts overlapping blocks side by side and others full width", () => {
    const lanes = layoutLanes([block("a", 540, 60), block("b", 570, 60), block("c", 700, 30)]);
    const lane = (id: string) => lanes.find((l) => l.item.id === id)!;
    expect([lane("a").lanes, lane("b").lanes, lane("c").lanes]).toEqual([2, 2, 1]);
    expect(lane("b").lane).toBe(1);
  });

  it("counts booked time without breaks or skipped blocks", () => {
    expect(bookedMinutes([block("a", 540, 60), block("b", 600, 15, { kind: "break" }), block("c", 615, 30, { status: "skipped" })])).toBe(60);
  });

  it("finds the block happening now", () => {
    const blocks = [block("a", 540, 60), block("b", 600, 15, { kind: "break" })];
    expect(blockAt(blocks, "2026-12-01", 559)?.id).toBe("a");
    expect(blockAt(blocks, "2026-12-01", 605)).toBeUndefined();
  });

  it("snaps to a quarter hour", () => {
    expect([snap(7), snap(8), snap(52)]).toEqual([0, 15, 45]);
  });
});
