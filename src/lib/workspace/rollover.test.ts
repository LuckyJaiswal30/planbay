import { describe, expect, it } from "vitest";
import { nextFreeSlot, rollOver, staleBlocks } from "./rollover";
import type { Block, Workspace } from "./types";

const block = (id: string, date: string, start_min: number, dur_min: number, fields: Partial<Block> = {}) =>
  ({ id, date, start_min, dur_min, kind: "focus", status: "planned", task_id: null, after_id: null, ...fields }) as Block;
const day = { start: 480, end: 1080 };

describe("rollover", () => {
  it("finds unfinished focus, learning and admin blocks from the last week", () => {
    const ws = {
      tasks: [{ id: "t", status: "done" }],
      blocks: [
        block("a", "2026-11-30", 540, 60),
        block("meeting", "2026-11-30", 600, 60, { kind: "meeting" }),
        block("done", "2026-11-30", 660, 60, { status: "done" }),
        block("finished-task", "2026-11-30", 720, 60, { task_id: "t" }),
        block("old", "2026-11-20", 540, 60),
        block("today", "2026-12-01", 540, 60),
      ],
    } as unknown as Workspace;
    expect(staleBlocks(ws, "2026-12-01").map((b) => b.id)).toEqual(["a"]);
  });

  it("puts blocks in the first free time from now", () => {
    const stale = [block("a", "2026-11-30", 540, 60)];
    const blocks = [...stale, block("busy", "2026-12-01", 600, 120)];
    const { moved } = rollOver(blocks, stale, { today: "2026-12-01", now: 590, ...day });
    expect(moved[0]).toMatchObject({ date: "2026-12-01", start_min: 720, after_id: null });
  });

  it("skips the weekend and reports what doesn't fit", () => {
    const stale = [block("a", "2026-12-03", 540, 60), block("huge", "2026-12-03", 540, 700)];
    const { moved, left } = rollOver(stale, stale, { today: "2026-12-04", now: 1070, ...day });
    expect(moved[0].date).toBe("2026-12-07");
    expect(left.map((b) => b.id)).toEqual(["huge"]);
  });

  it("suggests the first free time from now for a new block", () => {
    const blocks = [block("busy", "2026-12-01", 600, 120), block("skipped", "2026-12-01", 720, 60, { status: "skipped" })];
    const bounds = { today: "2026-12-01", now: 590, ...day };
    expect(nextFreeSlot(blocks, 60, "2026-12-01", bounds)).toEqual({ date: "2026-12-01", start_min: 720 });
    expect(nextFreeSlot(blocks, 60, "2026-11-30", bounds)).toEqual({ date: "2026-12-01", start_min: 720 });
    expect(nextFreeSlot(blocks, 60, "2026-12-03", bounds)).toEqual({ date: "2026-12-03", start_min: 480 });
    expect(nextFreeSlot(blocks, 60, "2026-12-01", { ...bounds, now: 1050 })).toEqual({ date: "2026-12-02", start_min: 480 });
  });
});
