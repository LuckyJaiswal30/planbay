import { describe, expect, it } from "vitest";
import { rank } from "./search";

const items = [
  { label: "Write docs", hint: "API-2" },
  { label: "Docs site", hint: "SITE-1" },
  { label: "Refund bug", hint: "API-4", keywords: "billing docs" },
  { label: "Lunch", hint: "Planner" },
];

describe("rank", () => {
  it("puts prefix matches before other matches and drops the rest", () => {
    expect(rank(items, "docs").map((i) => i.label)).toEqual(["Docs site", "Write docs", "Refund bug"]);
  });

  it("matches hints such as task keys", () => {
    expect(rank(items, "api-4").map((i) => i.label)).toEqual(["Refund bug"]);
  });

  it("returns everything for an empty query", () => {
    expect(rank(items, "  ")).toHaveLength(4);
  });
});
