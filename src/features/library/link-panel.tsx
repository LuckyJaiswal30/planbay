"use client";

import { Button, buttonClass } from "@/components/ui/button";
import { CommitInput, CommitTextarea, Field, FormMessage, TagInput } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { Missing } from "@/features/panels/panels";
import { useEditable } from "@/features/panels/use-editable";
import { useWorkspace } from "@/features/workspace/store";
import { hostOf } from "@/lib/workspace/queries";
import type { LinkItem } from "@/lib/workspace/types";

const VALID = /^https?:\/\/\S+\.\S+/i;

export function LinkPanel({ id, draft, onClose }: { id?: string; draft?: Partial<LinkItem>; onClose: () => void }) {
  const { ws, update } = useWorkspace();
  const {
    value: link,
    set,
    isNew,
    missing,
  } = useEditable("links", id, () => ({
    id: crypto.randomUUID(),
    title: "",
    url: "",
    description: "",
    project_id: null,
    tags: [],
    created_at: new Date().toISOString(),
    ...draft,
  }));

  if (missing)
    return (
      <Sheet title="Link" side onClose={onClose}>
        <Missing what="link" onClose={onClose} />
      </Sheet>
    );

  const valid = VALID.test(link.url);

  const create = () => {
    if (!valid) return;
    const title = link.title.trim() || hostOf(link.url);
    update(
      (d) => {
        d.links.unshift({ ...link, title, url: link.url.trim() });
        return `Saved ${title}`;
      },
      { undo: true },
    );
    onClose();
  };

  const remove = () => {
    update(
      (d) => {
        d.links = d.links.filter((l) => l.id !== link.id);
        return `Removed ${link.title}`;
      },
      { undo: true },
    );
    onClose();
  };

  return (
    <Sheet
      side
      label={isNew ? "Save a link" : link.title}
      onClose={onClose}
      title={
        <>
          {isNew ? "Save a link" : link.title}
          <br />
          <small>{link.url ? hostOf(link.url) : "Docs, references, inspiration"}</small>
        </>
      }
      footer={
        isNew ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={create} disabled={!valid}>
              Save link
            </Button>
          </>
        ) : (
          <>
            <Button icon="trash" variant="danger" onClick={remove}>
              Remove
            </Button>
            <a className={buttonClass()} href={link.url} target="_blank" rel="noopener noreferrer">
              <Icon name="external" size={16} /> Open
            </a>
          </>
        )
      }
    >
      <Field label="Address">
        {isNew ? (
          <input
            type="url"
            value={link.url}
            onChange={(e) => set({ url: e.target.value.trim() })}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="https://nextjs.org/docs"
            data-autofocus
          />
        ) : (
          <CommitInput type="url" value={link.url} onCommit={(v) => VALID.test(v.trim()) && set({ url: v.trim() })} />
        )}
      </Field>
      {isNew && link.url && !valid && <FormMessage tone="error">Addresses start with http:// or https://</FormMessage>}
      <Field label="Title">
        {isNew ? (
          <input value={link.title} onChange={(e) => set({ title: e.target.value })} placeholder={link.url ? hostOf(link.url) : "Next.js docs"} maxLength={200} />
        ) : (
          <CommitInput value={link.title} onCommit={(v) => v.trim() && set({ title: v.trim() })} maxLength={200} />
        )}
      </Field>
      <Field label="Why it's useful">
        {isNew ? (
          <textarea value={link.description} onChange={(e) => set({ description: e.target.value })} rows={3} />
        ) : (
          <CommitTextarea value={link.description} onCommit={(description) => set({ description })} rows={3} />
        )}
      </Field>
      <Field label="Project">
        <select value={link.project_id ?? ""} onChange={(e) => set({ project_id: e.target.value || null })}>
          <option value="">No project</option>
          {ws.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <TagInput label="Tags" value={link.tags} onChange={(tags) => set({ tags })} placeholder="docs, reference" />
    </Sheet>
  );
}
