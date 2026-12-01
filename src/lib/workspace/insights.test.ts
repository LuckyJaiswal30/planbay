import { describe, expect, it } from "vitest";
import { adjusted, calibration, describeFactor, planLength } from "./insights";
import type { Block, Task, Workspace } from "./types";

const task = (id: string, estimate: number, fields: Partial<Task> = {}) => ({ id, estimate_min: estimate, status: "done", done_at: "2026-11-25T12:00:00Z", ...fields }) as Task;
const logged = (task_id: string, dur_min: number) => ({ task_id, dur_min, status: "done" }) as Block;

describe("estimate calibration", () => {
  it("waits for three finished tasks", () => {
    const ws = { tasks: [task("a", 60), task("b", 60)], blocks: [logged("a", 90), logged("b", 90)] } as unknown as Workspace;
    expect(calibration(ws, "2026-12-01").factor).toBeNull();
  });

  it("uses the median so one runaway task can't skew it", () => {
    const ws = { tasks: [task("a", 60), task("b", 60), task("c", 60)], blocks: [logged("a", 90), logged("b", 96), logged("c", 600)] } as unknown as Workspace;
    expect(calibration(ws, "2026-12-01").factor).toBe(1.6);
  });

  it("sizes new blocks from the factor minus time already logged", () => {
    expect(adjusted(60, 1.5)).toBe(90);
    expect(adjusted(60, 10)).toBe(180);
    const ws = { blocks: [logged("open", 30)] } as unknown as Workspace;
    expect(planLength(ws, task("open", 120, { status: "doing" }), 1.5)).toBe(150);
    expect(planLength(ws, task("none", 0), null)).toBe(60);
  });

  it("says what the factor means", () => {
    expect(describeFactor(1)).toBe("Your estimates are about right");
    expect(describeFactor(1.6)).toBe("You usually take 1.6× your estimate");
    expect(describeFactor(0.5)).toBe("You usually finish in 50% of your estimate");
  });
});
