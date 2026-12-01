import * as z from "zod";

export type TaskRef = { id: string; key: string; status: string };
export type Move = { task: TaskRef; to: "doing" | "review" | "done"; text: string };

const RANK: Record<string, number> = { backlog: 0, todo: 0, doing: 1, review: 2, done: 3 };
const NAME = { doing: "In progress", review: "Review", done: "Done" } as const;
const KEY = /\b([A-Z][A-Z0-9]{1,5}-\d{1,6})\b/g;
const CLOSING = /\b(?:fix(?:e[sd])?|close[sd]?|resolve[sd]?)\s*:?\s+([A-Za-z][A-Za-z0-9]{1,5}-\d{1,6})\b/gi;

const push = z.object({
  ref: z.string(),
  repository: z.object({ full_name: z.string(), default_branch: z.string() }),
  commits: z.array(z.object({ id: z.string(), message: z.string() })).max(2000),
});

const pull = z.object({
  action: z.string(),
  repository: z.object({ full_name: z.string() }),
  pull_request: z.object({
    number: z.int(),
    title: z.string(),
    body: z.string().nullable(),
    draft: z.boolean().optional(),
    merged: z.boolean().nullable().optional(),
    head: z.object({ ref: z.string() }),
  }),
});

export const keysIn = (text: string) => [...new Set([...text.matchAll(KEY)].map((m) => m[1]))];
const closedIn = (text: string) => new Set([...text.matchAll(CLOSING)].map((m) => m[1].toUpperCase()));

/**
 * Turns a GitHub push or pull_request payload into task moves. A commit that mentions API-12 starts it,
 * "fixes API-12" on the default branch finishes it, an open pull request puts it in Review and a merged
 * one marks it Done. Tasks only ever move forward, so a late or replayed event can't undo progress.
 */
export function planMoves(event: string, payload: unknown, tasks: Map<string, TaskRef>): Move[] {
  const best = new Map<string, Move>();
  const propose = (key: string, to: Move["to"], why: string) => {
    const task = tasks.get(key);
    if (!task || RANK[to] <= (RANK[task.status] ?? 0)) return;
    const already = best.get(task.id);
    if (already && RANK[already.to] >= RANK[to]) return;
    best.set(task.id, { task, to, text: `${key} moved to ${NAME[to]}: ${why}`.slice(0, 480) });
  };

  if (event === "push") {
    const p = push.safeParse(payload);
    if (!p.success) return [];
    const onDefault = p.data.ref === `refs/heads/${p.data.repository.default_branch}`;
    for (const commit of p.data.commits) {
      const closes = onDefault ? closedIn(commit.message) : new Set<string>();
      for (const key of keysIn(commit.message)) propose(key, closes.has(key) ? "done" : "doing", `commit ${commit.id.slice(0, 7)} in ${p.data.repository.full_name}`);
    }
  }

  if (event === "pull_request") {
    const p = pull.safeParse(payload);
    if (!p.success) return [];
    const pr = p.data.pull_request;
    const keys = keysIn(`${pr.title}\n${pr.body ?? ""}\n${pr.head.ref.toUpperCase()}`);
    const why = `pull request #${pr.number} in ${p.data.repository.full_name}`;
    if (["opened", "reopened", "ready_for_review"].includes(p.data.action) && !pr.draft) keys.forEach((k) => propose(k, "review", `${why} opened`));
    if (p.data.action === "closed" && pr.merged) keys.forEach((k) => propose(k, "done", `${why} merged`));
  }

  return [...best.values()];
}
