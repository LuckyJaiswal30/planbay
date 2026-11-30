import type { Block } from "./types";

/** Focus and learning blocks count towards the weekly focus goal. */
export const isFocus = (b: Pick<Block, "kind">) => b.kind === "focus" || b.kind === "learning";

/** Minutes of focus in a set of blocks, skipping skipped ones. `dates` limits it to those days; `done` counts only finished blocks. */
export function focusMinutes(blocks: Block[], { dates, done = false }: { dates?: string[]; done?: boolean } = {}) {
  const days = dates && new Set(dates);
  return blocks.filter((b) => isFocus(b) && b.status !== "skipped" && (!done || b.status === "done") && (!days || days.has(b.date))).reduce((sum, b) => sum + b.dur_min, 0);
}
