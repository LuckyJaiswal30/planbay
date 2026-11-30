"use client";

import { Chip } from "@/components/ui/badges";
import { Button, buttonClass } from "@/components/ui/button";
import { CommitInput, CommitTextarea, Field, FieldRow, TagInput } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Row } from "@/components/ui/layout";
import { Sheet } from "@/components/ui/sheet";
import { Missing } from "@/features/panels/panels";
import { useEditable } from "@/features/panels/use-editable";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, today } from "@/lib/dates";
import type { Person } from "@/lib/workspace/types";
import { useTalkedToday } from "./use-talked-today";

const FOLLOW_UPS: [string, number][] = [
  ["Next week", 7],
  ["In 2 weeks", 14],
  ["In a month", 30],
  ["In 3 months", 90],
];

const newPerson = (fields: Partial<Person> = {}): Person => ({
  id: crypto.randomUUID(),
  name: "",
  role: "",
  company: "",
  email: "",
  url: "",
  notes: "",
  tags: [],
  last_contacted: null,
  next_follow_up: null,
  created_at: new Date().toISOString(),
  ...fields,
});

export function PersonPanel({ id, draft, onClose }: { id?: string; draft?: Partial<Person>; onClose: () => void }) {
  const { update } = useWorkspace();
  const talked = useTalkedToday();
  const { value: p, set, isNew, missing } = useEditable("people", id, () => newPerson(draft));

  if (missing)
    return (
      <Sheet title="Person" side onClose={onClose}>
        <Missing what="person" onClose={onClose} />
      </Sheet>
    );

  const create = () => {
    const name = p.name.trim();
    if (!name) return;
    update(
      (d) => {
        d.people.push({ ...p, name });
        return `Added ${name}`;
      },
      { undo: true },
    );
    onClose();
  };

  const remove = () => {
    update(
      (d) => {
        d.people = d.people.filter((x) => x.id !== p.id);
        return `Removed ${p.name}`;
      },
      { undo: true },
    );
    onClose();
  };

  const text = (field: "role" | "company" | "email" | "url", label: string, props: { type?: string; placeholder?: string } = {}) => (
    <Field label={label}>
      {isNew ? (
        <input {...props} value={p[field]} onChange={(e) => set({ [field]: e.target.value.trim() })} />
      ) : (
        <CommitInput {...props} value={p[field]} onCommit={(v) => set({ [field]: v.trim() })} />
      )}
    </Field>
  );

  return (
    <Sheet
      side
      label={isNew ? "Add a person" : p.name}
      onClose={onClose}
      title={
        <>
          {isNew ? "Add a person" : p.name}
          <br />
          <small>{[p.role, p.company].filter(Boolean).join(" at ") || "Clients, collaborators, mentors"}</small>
        </>
      }
      footer={
        isNew ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={create} disabled={!p.name.trim()}>
              Add person
            </Button>
          </>
        ) : (
          <>
            <Button icon="trash" variant="danger" onClick={remove}>
              Remove
            </Button>
            <Button icon="check" onClick={() => talked(p.id)} disabled={p.last_contacted === today()}>
              {p.last_contacted === today() ? "Logged today" : "Talked today"}
            </Button>
            {p.email && (
              <a className={buttonClass()} href={`mailto:${p.email}`}>
                <Icon name="mail" size={16} /> Email
              </a>
            )}
          </>
        )
      }
    >
      <Field label="Name">
        {isNew ? (
          <input value={p.name} onChange={(e) => set({ name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && create()} maxLength={120} data-autofocus />
        ) : (
          <CommitInput value={p.name} onCommit={(v) => v.trim() && set({ name: v.trim() })} maxLength={120} />
        )}
      </Field>
      <FieldRow>
        {text("role", "Role", { placeholder: "Product lead" })}
        {text("company", "Company")}
      </FieldRow>
      <FieldRow>
        {text("email", "Email", { type: "email" })}
        {text("url", "Website or profile", { type: "url", placeholder: "https://" })}
      </FieldRow>
      <FieldRow>
        <Field label="Last talked">
          <input type="date" value={p.last_contacted ?? ""} onChange={(e) => set({ last_contacted: e.target.value || null })} />
        </Field>
        <Field label="Follow up on">
          <input type="date" value={p.next_follow_up ?? ""} onChange={(e) => set({ next_follow_up: e.target.value || null })} />
        </Field>
      </FieldRow>
      <Row>
        {FOLLOW_UPS.map(([label, days]) => (
          <Chip key={label} pressed={p.next_follow_up === addDays(today(), days)} onClick={() => set({ next_follow_up: addDays(today(), days) })}>
            {label}
          </Chip>
        ))}
        {p.next_follow_up && <Chip onClick={() => set({ next_follow_up: null })}>No follow-up</Chip>}
      </Row>
      <TagInput label="Tags" value={p.tags} onChange={(tags) => set({ tags })} placeholder="client, peer" />
      <Field label="Notes">
        {isNew ? (
          <textarea value={p.notes} onChange={(e) => set({ notes: e.target.value })} rows={5} placeholder="What you talked about, what you promised." />
        ) : (
          <CommitTextarea value={p.notes} onCommit={(notes) => set({ notes })} rows={5} placeholder="What you talked about, what you promised." />
        )}
      </Field>
    </Sheet>
  );
}
