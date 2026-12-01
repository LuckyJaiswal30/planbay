"use client";

import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import { diffWorkspace, hasChanges } from "@/lib/workspace/diff";
import type { Activity, DateRange, Workspace } from "@/lib/workspace/types";
import { fetchBlocks, fetchWorkspace, persist, type SaveResult } from "@/server/actions/workspace";

export type Account = { id: string; email: string };
export type SaveState = "saved" | "saving" | "error";
export type Toast = { id: number; text: string; tone?: "error" | "ok"; undo?: () => void };
type Log = Pick<Activity, "kind" | "text"> & { href?: string | null };
/** `local` shows a change that is already saved elsewhere (like an uploaded file), so only its log entry is sent. */
type UpdateOptions = { undo?: boolean; log?: Log; local?: boolean };

type Store = {
  ws: Workspace;
  account: Account;
  range: DateRange;
  saveState: SaveState;
  toast: Toast | null;
  /** Applies a change to a copy of the workspace, shows it at once and saves only the difference. A returned string becomes a toast. */
  update: (change: (draft: Workspace) => string | void, options?: UpdateOptions) => void;
  notify: (text: string, options?: Omit<Toast, "id" | "text">) => void;
  dismiss: () => void;
  ensureRange: (range: DateRange) => Promise<void>;
  replace: (ws: Workspace) => void;
};

const WorkspaceContext = createContext<Store | null>(null);

const activityRow = (log: Log): Activity => ({
  id: crypto.randomUUID(),
  kind: log.kind,
  text: log.text,
  href: log.href ?? null,
  read: false,
  created_at: new Date().toISOString(),
});

export function WorkspaceProvider({ initial, account, range: initialRange, children }: { initial: Workspace; account: Account; range: DateRange; children: ReactNode }) {
  const [ws, setWs] = useState(initial);
  const [range, setRange] = useState(initialRange);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [toast, setToast] = useState<Toast | null>(null);
  const current = useRef(initial);
  const loaded = useRef(initialRange);
  const queue = useRef(Promise.resolve());
  const pending = useRef(0);

  const show = (next: Workspace) => {
    current.current = next;
    setWs(next);
  };

  const notify: Store["notify"] = (text, options) => setToast({ id: Date.now() + Math.random(), text, ...options });

  /** Saves one change after the previous ones, so the server always sees edits in order. A failed save rolls back if nothing newer was made on top of it. */
  const save = (prev: Workspace, next: Workspace) => {
    const changes = diffWorkspace(prev, next);
    if (!hasChanges(changes)) return;
    pending.current += 1;
    setSaveState("saving");
    queue.current = queue.current.then(async () => {
      const result: SaveResult = await persist(changes).catch(() => ({ ok: false, error: "Can't reach the server. Check your connection." }));
      pending.current -= 1;
      if (result.ok) return void (pending.current === 0 && setSaveState("saved"));
      setSaveState("error");
      if (current.current === next) {
        show(prev);
        notify(`Not saved: ${result.error}`, { tone: "error" });
      } else notify(`Some changes were not saved: ${result.error} Reload to see what was kept.`, { tone: "error" });
    });
  };

  const update: Store["update"] = (change, options) => {
    const prev = current.current;
    const next = structuredClone(prev);
    const message = change(next);
    if (options?.log) next.activity = [activityRow(options.log), ...next.activity].slice(0, 60);
    show(next);
    save(options?.local ? { ...next, activity: prev.activity } : prev, next);
    if (!message) return;
    const undo = () => {
      const now = current.current;
      const restored = { ...structuredClone(prev), activity: now.activity };
      show(restored);
      save(now, restored);
      notify("Undone");
    };
    notify(message, { undo: options?.undo ? undo : undefined });
  };

  const ensureRange: Store["ensureRange"] = async (wanted) => {
    const have = loaded.current;
    if (wanted.from >= have.from && wanted.to <= have.to) return;
    const merged = { from: wanted.from < have.from ? wanted.from : have.from, to: wanted.to > have.to ? wanted.to : have.to };
    const rows = await fetchBlocks(merged);
    loaded.current = merged;
    setRange(merged);
    const known = new Set(current.current.blocks.map((b) => b.id));
    show({ ...current.current, blocks: [...current.current.blocks, ...rows.filter((b) => !known.has(b.id))] });
  };

  useEffect(() => {
    const refresh = async () => {
      if (pending.current > 0 || document.visibilityState !== "visible") return;
      const before = current.current;
      const fresh = await fetchWorkspace(loaded.current).catch(() => null);
      if (fresh && current.current === before && pending.current === 0) show(fresh);
    };
    const warn = (e: BeforeUnloadEvent) => pending.current > 0 && e.preventDefault();
    window.addEventListener("focus", refresh);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);

  const value: Store = { ws, account, range, saveState, toast, update, notify, dismiss: () => setToast(null), ensureRange, replace: show };
  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}

export function useWorkspace() {
  const store = use(WorkspaceContext);
  if (!store) throw new Error("useWorkspace must be used inside <WorkspaceProvider>.");
  return store;
}
