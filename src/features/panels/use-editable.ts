"use client";

import { useState } from "react";
import { useWorkspace } from "@/features/workspace/store";
import type { Collection, RowOf } from "@/lib/workspace/types";

/**
 * Editing state for a panel. A new row is a local draft until it is added; an existing row saves on
 * every change. `missing` is true when the row was deleted elsewhere while the panel was open.
 */
export function useEditable<K extends Collection>(collection: K, id: string | undefined, make: () => RowOf[K]) {
  const { ws, update } = useWorkspace();
  const rows = ws[collection] as RowOf[K][];
  const existing = id ? rows.find((r) => r.id === id) : undefined;
  const [draft, setDraft] = useState(make);
  const isNew = !existing;
  const value = existing ?? draft;

  const set = (patch: Partial<RowOf[K]>) => {
    if (isNew) return setDraft((d) => ({ ...d, ...patch }));
    update((d) => {
      const row = (d[collection] as RowOf[K][]).find((r) => r.id === value.id);
      if (row) Object.assign(row, patch);
    });
  };

  return { value, set, isNew, missing: Boolean(id) && !existing };
}
