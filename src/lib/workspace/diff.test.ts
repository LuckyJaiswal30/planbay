import { describe, expect, it } from "vitest";
import { diffWorkspace, hasChanges } from "./diff";
import type { Workspace } from "./types";

const empty = (): Workspace => ({
  profile: {
    id: "u",
    full_name: "",
    title: "",
    workspace_name: "Shipdeck",
    focus_goal_hours: 20,
    day_start: 480,
    day_end: 1320,
    week_start: 1,
    density: "comfortable",
    onboarded: true,
    idle_lock_min: 0,
    storage_quota: 524288000,
    vault_salt: null,
    vault_check: null,
    rollover: "ask",
    review_reminder: true,
  },
  projects: [],
  tasks: [],
  blocks: [],
  events: [],
  notes: [],
  links: [],
  people: [],
  files: [],
  interruptions: [],
  activity: [],
});

const link = (id: string, title = "Docs") => ({ id, title, url: "https://example.com", description: "", project_id: null, tags: [], created_at: "2026-12-01T00:00:00Z" });

describe("diffWorkspace", () => {
  it("finds nothing when nothing changed", () => {
    const ws = empty();
    expect(hasChanges(diffWorkspace(ws, structuredClone(ws)))).toBe(false);
  });

  it("returns only added, changed and removed rows", () => {
    const prev = { ...empty(), links: [link("a"), link("b"), link("c")] };
    const next = { ...prev, links: [link("a"), link("b", "Renamed"), link("d")] };
    const changes = diffWorkspace(prev, next);
    expect((changes.upsert.links as { id: string }[]).map((r) => r.id)).toEqual(["b", "d"]);
    expect(changes.remove.links).toEqual(["c"]);
    expect(changes.upsert.tasks).toBeUndefined();
  });

  it("includes the profile only when it changed", () => {
    const prev = empty();
    const next = { ...prev, profile: { ...prev.profile, focus_goal_hours: 25 } };
    expect(diffWorkspace(prev, next).profile).toMatchObject({ focus_goal_hours: 25 });
    expect(diffWorkspace(prev, { ...prev }).profile).toBeUndefined();
  });
});
