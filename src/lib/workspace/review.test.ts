import { describe, expect, it } from "vitest";
import { createSample } from "./sample";
import { REVIEW_TAG, reviewDue, reviewTitle, reviewWeek, writeReview } from "./review";
import type { Workspace } from "./types";

const profile = { week_start: 1, focus_goal_hours: 20 } as Workspace["profile"];

describe("weekly review", () => {
  it("reviews last week early in the week and this week later on", () => {
    expect(reviewWeek("2026-12-01", 1)).toBe("2026-11-23");
    expect(reviewWeek("2026-12-03", 1)).toBe("2026-11-30");
  });

  it("is due from Friday afternoon until it's written", () => {
    const ws = { profile, notes: [] } as unknown as Workspace;
    expect(reviewDue(ws, new Date("2026-12-03T15:00:00"))).toBeNull();
    expect(reviewDue(ws, new Date("2026-12-04T13:00:00"))).toBeNull();
    expect(reviewDue(ws, new Date("2026-12-04T15:00:00"))).toBe("2026-11-30");
    const written = { profile, notes: [{ title: reviewTitle("2026-11-30"), tags: [REVIEW_TAG] }] } as unknown as Workspace;
    expect(reviewDue(written, new Date("2026-12-05T10:00:00"))).toBeNull();
  });

  it("writes a review from a real week", () => {
    const ws = { profile, ...createSample("2026-11-27", 1) } as unknown as Workspace;
    const { title, body } = writeReview(ws, "2026-11-23");
    expect(title).toBe("Review: week of 23 Nov 2026");
    expect(body).toContain("## Numbers");
    expect(body).toContain("## Looking back");
  });
});
