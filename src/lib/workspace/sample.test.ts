import * as z from "zod";
import { describe, expect, it } from "vitest";
import { createSample } from "./sample";
import { schemas } from "./schema";
import { COLLECTIONS } from "./types";

describe("sample workspace", () => {
  const sample = createSample("2026-12-01", 1);

  it("only contains rows the server accepts", () => {
    for (const name of COLLECTIONS) expect(z.array(schemas[name]).safeParse(sample[name]).error?.issues ?? []).toEqual([]);
  });

  it("has a planned today and history to report on", () => {
    expect(sample.blocks.some((b) => b.date === "2026-12-01")).toBe(true);
    expect(sample.blocks.filter((b) => b.date < "2026-11-01" && b.status === "done").length).toBeGreaterThan(20);
    expect(new Set(sample.tasks.map((t) => t.number)).size).toBe(sample.tasks.length);
  });

  it("keeps references inside the sample", () => {
    const ids = new Set(sample.projects.map((p) => p.id));
    expect(sample.tasks.every((t) => t.project_id === null || ids.has(t.project_id))).toBe(true);
  });
});
