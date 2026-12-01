"use client";

import { Chip } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { CommitInput, CommitTextarea, Field, FieldRow } from "@/components/ui/form";
import { Row, SectionLabel } from "@/components/ui/layout";
import { Sheet } from "@/components/ui/sheet";
import { Missing } from "@/features/panels/panels";
import { useEditable } from "@/features/panels/use-editable";
import { useWorkspace } from "@/features/workspace/store";
import { formatDate, formatTime, parseTime, relativeDay, today } from "@/lib/dates";
import { lowerFirst } from "@/lib/names";
import { EVENT_KIND, type CalEvent, type EventKind } from "@/lib/workspace/types";
import styles from "./calendar.module.css";

const newEvent = (fields: Partial<CalEvent> = {}): CalEvent => ({
  id: crypto.randomUUID(),
  date: today(),
  start_min: null,
  title: "",
  kind: "meeting",
  project_id: null,
  notes: "",
  created_at: new Date().toISOString(),
  ...fields,
});

export function EventPanel({ id, draft, onClose }: { id?: string; draft?: Partial<CalEvent>; onClose: () => void }) {
  const { ws, update } = useWorkspace();
  const { value: e, set, isNew, missing } = useEditable("events", id, () => newEvent(draft));

  if (missing)
    return (
      <Sheet title="Event" side onClose={onClose}>
        <Missing what="event" onClose={onClose} />
      </Sheet>
    );

  const create = () => {
    const title = e.title.trim();
    if (!title) return;
    update(
      (d) => {
        d.events.push({ ...e, title });
        return `Added ${title} on ${formatDate(e.date, { weekday: "short", day: "numeric", month: "short" })}`;
      },
      { undo: true },
    );
    onClose();
  };

  const remove = () => {
    update(
      (d) => {
        d.events = d.events.filter((x) => x.id !== e.id);
        return `Deleted ${e.title}`;
      },
      { undo: true },
    );
    onClose();
  };

  return (
    <Sheet
      side
      label={isNew ? "New event" : e.title}
      onClose={onClose}
      title={
        <>
          {isNew ? "New event" : e.title}
          <br />
          <small>
            {formatDate(e.date, { weekday: "long", day: "numeric", month: "long" })}, {lowerFirst(relativeDay(e.date))}
          </small>
        </>
      }
      footer={
        isNew ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={create} disabled={!e.title.trim()}>
              Add event
            </Button>
          </>
        ) : (
          <Button icon="trash" variant="danger" onClick={remove}>
            Delete event
          </Button>
        )
      }
    >
      <Field label="Title">
        {isNew ? (
          <input
            value={e.title}
            onChange={(ev) => set({ title: ev.target.value })}
            onKeyDown={(ev) => ev.key === "Enter" && create()}
            placeholder="Design review"
            maxLength={200}
            data-autofocus
          />
        ) : (
          <CommitInput value={e.title} onCommit={(v) => v.trim() && set({ title: v.trim() })} maxLength={200} />
        )}
      </Field>
      <SectionLabel>Kind</SectionLabel>
      <Row>
        {(Object.keys(EVENT_KIND) as EventKind[]).map((k) => (
          <Chip key={k} pressed={e.kind === k} onClick={() => set({ kind: k })}>
            <i className={styles.key} data-kind={k} />
            {EVENT_KIND[k]}
          </Chip>
        ))}
      </Row>
      <FieldRow>
        <Field label="Day">
          <input type="date" value={e.date} onChange={(ev) => ev.target.value && set({ date: ev.target.value })} />
        </Field>
        <Field label="Time" hint="Leave empty for all day">
          <input
            type="time"
            step={900}
            value={e.start_min === null ? "" : formatTime(e.start_min)}
            onChange={(ev) => set({ start_min: ev.target.value ? parseTime(ev.target.value) : null })}
          />
        </Field>
      </FieldRow>
      <Field label="Project">
        <select value={e.project_id ?? ""} onChange={(ev) => set({ project_id: ev.target.value || null })}>
          <option value="">No project</option>
          {ws.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Notes">
        {isNew ? (
          <textarea value={e.notes} onChange={(ev) => set({ notes: ev.target.value })} rows={4} />
        ) : (
          <CommitTextarea value={e.notes} onCommit={(notes) => set({ notes })} rows={4} />
        )}
      </Field>
    </Sheet>
  );
}
