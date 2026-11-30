import { focusMinutes } from "./blocks";
import type { Project, Workspace } from "./types";

export const KEY_PATTERN = /^[A-Z][A-Z0-9]{1,5}$/;

/** Suggests a short project key from its name (Command Gate becomes CG), adding a number when it's taken. */
export function suggestKey(name: string, taken: string[]) {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const initials = words.length > 1 ? words.map((w) => w[0]).join("") : (words[0] ?? "");
  let base = initials.replace(/^[0-9]+/, "").slice(0, 4);
  if (base.length < 2) base = (words[0] ?? "").replace(/^[0-9]+/, "").slice(0, 4);
  if (base.length < 2) base = "PRJ";
  let key = base;
  for (let n = 2; taken.includes(key); n++) key = `${base}${n}`;
  return key;
}

export function projectStats(project: Project, ws: Workspace) {
  const tasks = ws.tasks.filter((t) => t.project_id === project.id);
  const done = tasks.filter((t) => t.status === "done").length;
  return {
    total: tasks.length,
    done,
    open: tasks.length - done,
    focus: focusMinutes(
      ws.blocks.filter((b) => b.project_id === project.id),
      { done: true },
    ),
  };
}

export function newProject(ws: Workspace, fields: Partial<Project> = {}): Project {
  return {
    id: crypto.randomUUID(),
    key: "",
    name: "",
    description: "",
    status: "active",
    stage: 0,
    progress: 0,
    repo_url: null,
    live_url: null,
    tags: [],
    due: null,
    sort: ws.projects.length + 1,
    created_at: new Date().toISOString(),
    ...fields,
  };
}
