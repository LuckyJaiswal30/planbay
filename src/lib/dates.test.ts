import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  daysBetween,
  dueLabel,
  formatClock,
  formatDuration,
  formatHours,
  formatTime,
  monthGrid,
  parseTime,
  relativeDay,
  startOfMonth,
  startOfWeek,
  timeAgo,
  weekDays,
} from "./dates";

describe("calendar days", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("counts whole days, even across daylight saving changes", () => {
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2026-10-31", "2026-10-24")).toBe(-7);
  });

  it("finds the start of the week for Monday and Sunday weeks", () => {
    expect(startOfWeek("2026-12-03", 1)).toBe("2026-11-30");
    expect(startOfWeek("2026-12-03", 0)).toBe("2026-11-29");
    expect(weekDays("2026-12-06", 1)).toHaveLength(7);
    expect(weekDays("2026-12-06", 1)[0]).toBe("2026-11-30");
  });
});

describe("formatting", () => {
  it("formats and parses times of day", () => {
    expect(formatTime(545)).toBe("09:05");
    expect(parseTime("09:05")).toBe(545);
  });

  it("formats durations and hours", () => {
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(95)).toBe("1h 35m");
    expect(formatHours(90)).toBe("1.5h");
    expect(formatClock(3725)).toBe("01:02:05");
  });

  it("describes days relative to today", () => {
    expect(relativeDay("2026-12-01", "2026-12-01")).toBe("Today");
    expect(relativeDay("2026-12-02", "2026-12-01")).toBe("Tomorrow");
    expect(relativeDay("2026-11-28", "2026-12-01")).toBe("3 days ago");
    expect(relativeDay("2026-12-08", "2026-12-01")).toBe("In 7 days");
    expect(dueLabel("2026-11-30", false, "2026-12-01")).toBe("1 day late");
    expect(dueLabel("2026-12-04", false, "2026-12-01")).toBe("In 3 days");
    expect(dueLabel(null)).toBe("No date");
  });

  it("says how long ago something happened", () => {
    const now = Date.parse("2026-12-01T12:00:00Z");
    expect(timeAgo("2026-12-01T11:59:30Z", now)).toBe("just now");
    expect(timeAgo("2026-12-01T11:00:00Z", now)).toBe("1h ago");
    expect(timeAgo("2026-11-30T12:00:00Z", now)).toBe("yesterday");
  });
});

describe("months", () => {
  it("lays out whole weeks around the month", () => {
    const grid = monthGrid("2026-12-15", 1);
    expect(grid[0]).toBe("2026-11-30");
    expect(grid.at(-1)).toBe("2027-01-03");
    expect(grid).toHaveLength(35);
  });

  it("moves between months from any day", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-01");
    expect(startOfMonth("2026-12-15")).toBe("2026-12-01");
  });
});
