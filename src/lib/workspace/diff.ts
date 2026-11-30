import type { Changes } from "./schema";
import { COLLECTIONS, type Workspace } from "./types";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Compares two snapshots and returns the rows to save or delete. Untouched collections are skipped by reference. */
export function diffWorkspace(prev: Workspace, next: Workspace): Changes {
  const changes: Changes = { upsert: {}, remove: {} };
  for (const name of COLLECTIONS) {
    if (prev[name] === next[name]) continue;
    const before = new Map<string, unknown>(prev[name].map((row) => [row.id, row]));
    const after = new Set(next[name].map((row) => row.id));
    const upsert = next[name].filter((row) => !same(before.get(row.id), row));
    const remove = [...before.keys()].filter((id) => !after.has(id));
    if (upsert.length) changes.upsert[name] = upsert;
    if (remove.length) changes.remove[name] = remove;
  }
  if (!same(prev.profile, next.profile)) changes.profile = next.profile;
  return changes;
}

export const hasChanges = (c: Changes) => Boolean(c.profile) || Object.keys(c.upsert).length > 0 || Object.keys(c.remove).length > 0;
