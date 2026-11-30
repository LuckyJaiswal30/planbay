import { describe, expect, it } from "vitest";
import { averageProgress, heatmap, streak, weeklySeries } from "./stats";
import type { Block, Project, Task, Workspace } from "./types";

const ws = (blocks: Partial<Block>[], tasks: Partial<Task>[] = []) =>
  ({ blocks: blocks.map((b) => ({ kind: "focus", status: "done", dur_min: 60, ...b })), tasks }) as unknown as Workspace;

describe("streak", () => {
  it("counts days in a row and lets today still count", () => {
    const w = ws([{ date: "2026-11-29" }, { date: "2026-11-30" }], [{ done_at: "2026-11-28T12:00:00" }]);
    expect(streak(w, "2026-12-01")).toBe(3);
  });

  it("breaks on a missed day", () => {
    expect(streak(ws([{ date: "2026-11-28" }]), "2026-12-01")).toBe(0);
  });

  it("ignores planned blocks and meetings", () => {
    expect(
      streak(
        ws([
          { date: "2026-12-01", status: "planned" },
          { date: "2026-12-01", kind: "meeting" },
        ]),
        "2026-12-01",
      ),
    ).toBe(0);
  });
});

describe("heatmap", () => {
  it("rates each day and leaves the future blank", () => {
    const grid = heatmap(ws([{ date: "2026-12-01", dur_min: 300 }]), 2, 1, "2026-12-01");
    const days = grid.flat();
    expect(days).toHaveLength(14);
    expect(days.find((d) => d.date === "2026-12-01")?.level).toBe(3);
    expect(days.find((d) => d.date === "2026-12-02")?.level).toBe(-1);
  });
});

describe("progress", () => {
  it("averages active projects only", () => {
    const projects = [
      { status: "active", progress: 40 },
      { status: "active", progress: 60 },
      { status: "paused", progress: 0 },
    ] as Project[];
    expect(averageProgress(projects)).toBe(50);
    expect(averageProgress([])).toBe(0);
  });
});

describe("weekly series", () => {
  it("adds up focus, meetings, shipped and on-time work per week", () => {
    const w = ws(
      [
        { date: "2026-11-30", dur_min: 90 },
        { date: "2026-12-01", status: "planned", dur_min: 60 },
        { date: "2026-12-01", kind: "meeting", dur_min: 30 },
        { date: "2026-11-24", dur_min: 60 },
      ],
      [
        { done_at: "2026-11-30T10:00:00", due: "2026-12-01" },
        { done_at: "2026-12-01T10:00:00", due: "2026-11-29" },
      ],
    );
    const [last, now] = weeklySeries(w, 2, 1, "2026-12-01");
    expect(last).toMatchObject({ start: "2026-11-23", focusDone: 1, shipped: 0, onTime: null });
    expect(now).toMatchObject({ start: "2026-11-30", focusDone: 1.5, focusPlanned: 2.5, meetings: 0.5, shipped: 2, onTime: 50 });
  });
});
