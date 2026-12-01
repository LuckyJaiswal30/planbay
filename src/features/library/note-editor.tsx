"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { pillSelectClass, Segmented, TagInput } from "@/components/ui/form";
import { Icon, type IconName } from "@/components/ui/icon";
import { Markdown } from "@/components/ui/markdown";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo } from "@/lib/dates";
import { download } from "@/lib/download";
import { prefixLines, toggleTask, wrapSelection, type Edit } from "@/lib/markdown";
import type { Note } from "@/lib/workspace/types";
import styles from "./library.module.css";

type Draft = { title: string; body: string };

/**
 * Saves typing 700 ms after it stops, and straight away when the editor closes, so switching notes or
 * leaving the page never loses words.
 */
function useAutosave(save: (draft: Draft) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<Draft | null>(null);
  const saver = useRef(save);
  useEffect(() => {
    saver.current = save;
  });
  useEffect(
    () => () => {
      if (timer.current && latest.current) saver.current(latest.current);
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return {
    schedule(draft: Draft) {
      latest.current = draft;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        saver.current(draft);
      }, 700);
    },
    cancel() {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    },
  };
}

const FORMATS: { label: string; icon?: IconName; glyph?: string; apply: (t: string, s: number, e: number) => Edit }[] = [
  { label: "Heading", glyph: "H", apply: (t, s, e) => prefixLines(t, s, e, "## ") },
  { label: "Bold", glyph: "B", apply: (t, s, e) => wrapSelection(t, s, e, "**", "bold text") },
  { label: "List", icon: "list", apply: (t, s, e) => prefixLines(t, s, e, "- ") },
  { label: "Checklist", icon: "check", apply: (t, s, e) => prefixLines(t, s, e, "- [ ] ") },
  { label: "Code", icon: "code", apply: (t, s, e) => wrapSelection(t, s, e, "`", "code") },
  {
    label: "Link",
    icon: "link",
    apply: (t, s, e) => {
      const label = t.slice(s, e) || "link text";
      return { text: `${t.slice(0, s)}[${label}](https://)${t.slice(e)}`, start: s + label.length + 3, end: s + label.length + 11 };
    },
  },
];

function FormatBar({ area, onChange }: { area: RefObject<HTMLTextAreaElement | null>; onChange: (text: string) => void }) {
  const run = (format: (typeof FORMATS)[number]) => {
    const el = area.current;
    if (!el) return;
    const edit = format.apply(el.value, el.selectionStart, el.selectionEnd);
    onChange(edit.text);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(edit.start, edit.end);
    });
  };
  return (
    <div className={styles.format} role="toolbar" aria-label="Formatting">
      {FORMATS.map((f) => (
        <button key={f.label} type="button" title={f.label} aria-label={f.label} onMouseDown={(e) => e.preventDefault()} onClick={() => run(f)}>
          {f.icon ? <Icon name={f.icon} size={15} /> : <b>{f.glyph}</b>}
        </button>
      ))}
      <span>Markdown</span>
    </div>
  );
}

export function NoteEditor({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const { ws, update } = useWorkspace();
  const [draft, setDraft] = useState<Draft>({ title: note.title, body: note.body });
  const [mode, setMode] = useState<"write" | "preview">(note.body ? "preview" : "write");
  const area = useRef<HTMLTextAreaElement>(null);

  const save = (patch: Partial<Note>) =>
    update((d) => {
      const row = d.notes.find((n) => n.id === note.id);
      if (row) Object.assign(row, patch, { updated_at: new Date().toISOString() });
    });
  const autosave = useAutosave(save);

  const change = (next: Draft) => {
    setDraft(next);
    autosave.schedule(next);
  };

  const remove = () => {
    autosave.cancel();
    update(
      (d) => {
        d.notes = d.notes.filter((n) => n.id !== note.id);
        return `Deleted ${note.title || "note"}`;
      },
      { undo: true },
    );
    onDeleted();
  };

  const words = draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0;

  return (
    <Card className={styles.editor} aria-label="Note">
      <div className={styles.bar}>
        <Segmented
          small
          label="Mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "write", label: "Write", icon: "edit" },
            { value: "preview", label: "Preview", icon: "doc" },
          ]}
        />
        <div>
          <Button size="sm" icon="pin" variant={note.pinned ? "primary" : undefined} aria-pressed={note.pinned} onClick={() => save({ pinned: !note.pinned })}>
            {note.pinned ? "Pinned" : "Pin"}
          </Button>
          <Button
            size="sm"
            icon="download"
            aria-label="Download as Markdown"
            onClick={() => download(`${(draft.title || "note").replace(/[^\w-]+/g, "-")}.md`, `# ${draft.title}\n\n${draft.body}`, "text/markdown")}
          />
          <Button size="sm" icon="trash" variant="danger" aria-label="Delete note" onClick={remove} />
        </div>
      </div>
      <input
        className={styles.title}
        value={draft.title}
        placeholder="Title"
        aria-label="Note title"
        maxLength={200}
        autoFocus={!note.title && !note.body}
        onChange={(e) => change({ ...draft, title: e.target.value })}
      />
      {mode === "write" ? (
        <>
          <FormatBar area={area} onChange={(body) => change({ ...draft, body })} />
          <textarea
            ref={area}
            className={styles.body}
            value={draft.body}
            maxLength={100000}
            aria-label="Note body"
            placeholder="Write in Markdown: # heading, - list, - [ ] todo, **bold**, `code`"
            onChange={(e) => change({ ...draft, body: e.target.value })}
          />
        </>
      ) : (
        <div className={styles.preview} onDoubleClick={() => setMode("write")}>
          {draft.body.trim() ? (
            <Markdown source={draft.body} onToggleTask={(line) => change({ ...draft, body: toggleTask(draft.body, line) })} />
          ) : (
            <p className={styles.meta}>Nothing written yet. Double-click to write.</p>
          )}
        </div>
      )}
      <div className={styles.foot}>
        <select className={pillSelectClass} value={note.project_id ?? ""} onChange={(e) => save({ project_id: e.target.value || null })} aria-label="Project">
          <option value="">No project</option>
          {ws.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div>
          <TagInput label="Tags" hideLabel value={note.tags} onChange={(tags) => save({ tags })} placeholder="Add tags" />
        </div>
        <small>
          {words} words, edited {timeAgo(note.updated_at ?? note.created_at)}
        </small>
      </div>
    </Card>
  );
}
