import { describe, expect, it } from "vitest";
import { hostOf, isOverdue, nextTaskNumber, sortBetween, taskKey } from "./queries";
import type { Project, Task } from "./types";

const project = { id: "p", key: "GATE" } as Project;
const task = (fields: Partial<Task>) => ({ id: "t", number: 1, project_id: null, status: "todo", due: null, sort: 0, ...fields }) as Task;

describe("task helpers", () => {
  it("builds keys from the project", () => {
    expect(taskKey(task({ number: 12, project_id: "p" }), [project])).toBe("GATE-12");
    expect(taskKey(task({ number: 3 }), [project])).toBe("TASK-3");
  });

  it("numbers new tasks after the highest", () => {
    expect(nextTaskNumber([task({ number: 4 }), task({ number: 9 })])).toBe(10);
    expect(nextTaskNumber([])).toBe(1);
  });

  it("knows when an open task is late", () => {
    expect(isOverdue(task({ due: "2026-11-30" }), "2026-12-01")).toBe(true);
    expect(isOverdue(task({ due: "2026-11-30", status: "done" }), "2026-12-01")).toBe(false);
    expect(isOverdue(task({ due: "2026-12-01" }), "2026-12-01")).toBe(false);
  });

  it("places a task between its neighbours", () => {
    const column = [task({ id: "a", sort: 1 }), task({ id: "b", sort: 2 }), task({ id: "c", sort: 4 })];
    expect(sortBetween(column, "c")).toBe(3);
    expect(sortBetween(column, "a")).toBe(0);
    expect(sortBetween(column)).toBe(5);
  });

  it("shows hosts without www", () => {
    expect(hostOf("https://www.example.com/a")).toBe("example.com");
    expect(hostOf("not a url")).toBe("not a url");
  });
});
