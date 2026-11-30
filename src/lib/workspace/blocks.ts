import type { Block } from "./types";

/** Focus and learning blocks count towards the weekly focus goal. */
export const isFocus = (b: Pick<Block, "kind">) => b.kind === "focus" || b.kind === "learning";

/** Minutes of focus in a set of blocks, skipping skipped ones. `dates` limits it to those days; `done` counts only finished blocks. */
export function focusMinutes(blocks: Block[], { dates, done = false }: { dates?: string[]; done?: boolean } = {}) {
  const days = dates && new Set(dates);
  return blocks.filter((b) => isFocus(b) && b.status !== "skipped" && (!done || b.status === "done") && (!days || days.has(b.date))).reduce((sum, b) => sum + b.dur_min, 0);
}

export function newBlock(fields: Partial<Block> & { date: string }, day: { start: number; end: number }): Block {
  return {
    id: crypto.randomUUID(),
    start_min: Math.max(day.start, Math.min(day.end - 60, 14 * 60)),
    dur_min: 60,
    kind: "focus",
    title: "",
    status: "planned",
    project_id: null,
    task_id: null,
    after_id: null,
    notes: "",
    created_at: new Date().toISOString(),
    ...fields,
  };
}
