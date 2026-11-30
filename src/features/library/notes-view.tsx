"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Chip } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, Empty, PageHeader } from "@/components/ui/card";
import { SearchField } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Note as Hint } from "@/components/ui/layout";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo } from "@/lib/dates";
import { plainText } from "@/lib/markdown";
import { byId } from "@/lib/workspace/queries";
import type { Note } from "@/lib/workspace/types";
import { LibraryTabs } from "./library-tabs";
import styles from "./library.module.css";
import { NoteEditor } from "./note-editor";

const blankNote = (): Note => {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), title: "", body: "", project_id: null, pinned: false, tags: [], created_at: now, updated_at: now };
};

export function NotesView() {
  const { ws, update } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const created = useRef(false);

  const sorted = ws.notes.toSorted((a, b) => Number(b.pinned) - Number(a.pinned) || (b.updated_at ?? b.created_at).localeCompare(a.updated_at ?? a.created_at));
  const selectedId = params.get("note") ?? sorted[0]?.id;
  const note = byId(ws.notes, selectedId);
  const select = (id: string | null) => router.replace(id ? `${path}?note=${id}` : path, { scroll: false });

  const create = () => {
    const fresh = blankNote();
    update((d) => void d.notes.unshift(fresh));
    select(fresh.id);
  };

  useEffect(() => {
    if (params.get("new") !== "1" || created.current) return;
    created.current = true;
    const fresh = blankNote();
    update((d) => void d.notes.unshift(fresh));
    router.replace(`${path}?note=${fresh.id}`, { scroll: false });
  }, [params, update, router, path]);

  const tags = [...new Set(ws.notes.flatMap((n) => n.tags))].sort();
  const needle = query.trim().toLowerCase();
  const list = sorted.filter((n) => (!tag || n.tags.includes(tag)) && (!needle || `${n.title} ${n.body}`.toLowerCase().includes(needle)));

  return (
    <>
      <PageHeader title="Library" sub="Notes, links and files for your projects.">
        <Button variant="primary" icon="plus" onClick={create}>
          New note
        </Button>
      </PageHeader>
      <LibraryTabs />
      <div className={styles.notes}>
        <Card className={styles.list} aria-label="Notes">
          <SearchField value={query} onChange={setQuery} label="Search notes" placeholder="Search notes" />
          {tags.length > 0 && (
            <div className={styles.chips}>
              <Chip pressed={!tag} onClick={() => setTag("")}>
                All
              </Chip>
              {tags.map((t) => (
                <Chip key={t} pressed={tag === t} onClick={() => setTag(tag === t ? "" : t)}>
                  {t}
                </Chip>
              ))}
            </div>
          )}
          {list.length === 0 ? (
            <Hint>{ws.notes.length ? "No notes match." : "No notes yet. Start one with New note."}</Hint>
          ) : (
            <ul className={styles.items}>
              {list.map((n) => (
                <li key={n.id}>
                  <button type="button" aria-current={n.id === note?.id ? "true" : undefined} onClick={() => select(n.id)}>
                    <span className={styles.itemTop}>
                      <b>{n.title || "Untitled"}</b>
                      {n.pinned && <Icon name="pin" size={13} />}
                    </span>
                    <small>{plainText(n.body).slice(0, 120) || "Empty note"}</small>
                    <span className={styles.meta}>
                      {timeAgo(n.updated_at ?? n.created_at)}
                      {n.project_id && `, ${byId(ws.projects, n.project_id)?.name ?? ""}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {note ? (
          <NoteEditor key={note.id} note={note} onDeleted={() => select(null)} />
        ) : (
          <Card>
            <Empty icon="doc" title="Pick a note or start a new one">
              <Button icon="plus" onClick={create}>
                New note
              </Button>
            </Empty>
          </Card>
        )}
      </div>
    </>
  );
}
