import { describe, expect, it } from "vitest";
import { focusMinutes } from "./blocks";
import { KEY_PATTERN, suggestKey } from "./projects";
import type { Block } from "./types";

describe("project keys", () => {
  it("uses initials for several words and the start of one word", () => {
    expect(suggestKey("Command Gate", [])).toBe("CG");
    expect(suggestKey("Shipdeck", [])).toBe("SHIP");
  });

  it("adds a number when the key is taken", () => {
    expect(suggestKey("Command Gate", ["CG"])).toBe("CG2");
    expect(suggestKey("Command Gate", ["CG", "CG2"])).toBe("CG3");
  });

  it("always produces a valid key", () => {
    for (const name of ["x", "42 things", "!!!", "Ünïcode Name", "a b c d e f g"]) expect(suggestKey(name, [])).toMatch(KEY_PATTERN);
  });
});

describe("focus minutes", () => {
  const block = (fields: Partial<Block>) => ({ kind: "focus", status: "done", dur_min: 60, date: "2026-12-01", ...fields }) as Block;

  it("counts focus and learning, not meetings or skipped time", () => {
    const blocks = [block({}), block({ kind: "learning", dur_min: 30 }), block({ kind: "meeting" }), block({ status: "skipped" })];
    expect(focusMinutes(blocks)).toBe(90);
  });

  it("can count only finished blocks on given days", () => {
    const blocks = [block({ status: "planned" }), block({ date: "2026-12-02" })];
    expect(focusMinutes(blocks, { done: true })).toBe(60);
    expect(focusMinutes(blocks, { dates: ["2026-12-01"] })).toBe(60);
  });
});
