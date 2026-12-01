"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Kbd } from "@/components/ui/badges";
import { Icon, type IconName } from "@/components/ui/icon";
import { usePanels, type Panel } from "@/features/panels/panels";
import { CREATE, useCreate } from "@/features/shell/create";
import { MORE, NAV } from "@/features/shell/nav";
import { switchTheme, useTheme } from "@/features/shell/theme";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, formatDate, formatTime, today } from "@/lib/dates";
import { rank } from "@/lib/search";
import { hostOf, taskKey } from "@/lib/workspace/queries";
import { EVENT_KIND, PROJECT_STATUS, TASK_STATUS } from "@/lib/workspace/types";
import styles from "./search.module.css";

type Item = { group: string; label: string; hint: string; icon: IconName; keywords?: string; run: () => void };

/** ⌘K: create things, jump to pages, or find any project, task, block, event, note, link or person. */
export function SearchPalette({ onClose }: { onClose: () => void }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const router = useRouter();
  const create = useCreate();
  const { resolved } = useTheme();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  const panel = (p: Panel) => () => open(p);
  const go = (href: string) => () => router.push(href);
  const items: Item[] = [
    ...CREATE.map((c) => ({ group: "Create", label: c.label, hint: c.key ? `Press ${c.key}` : "Action", icon: c.icon, run: () => create(c.kind) })),
    {
      group: "Create",
      label: `Switch to ${resolved === "dark" ? "light" : "dark"} mode`,
      hint: "Theme",
      icon: resolved === "dark" ? "sun" : "moon",
      run: () => switchTheme(resolved === "dark" ? "light" : "dark"),
    },
    ...[...NAV, ...MORE].map((n) => ({ group: "Go to", label: n.label, hint: `G then ${n.key.toUpperCase()}`, icon: n.icon, run: go(n.href) })),
    ...ws.projects.map((p) => ({
      group: "Projects",
      label: p.name,
      hint: `${p.key}, ${PROJECT_STATUS[p.status]}`,
      icon: "projects" as const,
      keywords: `${p.key} ${p.tags.join(" ")}`,
      run: panel({ type: "project", id: p.id }),
    })),
    ...ws.tasks.map((t) => ({
      group: "Tasks",
      label: t.title,
      hint: `${taskKey(t, ws.projects)}, ${TASK_STATUS[t.status]}`,
      icon: "check" as const,
      keywords: t.labels.join(" "),
      run: panel({ type: "task", id: t.id }),
    })),
    ...ws.blocks
      .filter((b) => b.date >= addDays(today(), -7))
      .map((b) => ({
        group: "Planner",
        label: b.title,
        hint: `${formatDate(b.date, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(b.start_min)}`,
        icon: "planner" as const,
        run: panel({ type: "block", id: b.id }),
      })),
    ...ws.events.map((e) => ({
      group: "Calendar",
      label: e.title,
      hint: `${formatDate(e.date, { day: "numeric", month: "short" })}, ${EVENT_KIND[e.kind]}`,
      icon: "calendar" as const,
      run: panel({ type: "event", id: e.id }),
    })),
    ...ws.notes.map((n) => ({
      group: "Notes",
      label: n.title || "Untitled note",
      hint: "Note",
      icon: "doc" as const,
      keywords: n.body.slice(0, 400),
      run: go(`/library?note=${n.id}`),
    })),
    ...ws.links.map((l) => ({
      group: "Links",
      label: l.title,
      hint: hostOf(l.url),
      icon: "link" as const,
      keywords: `${l.url} ${l.tags.join(" ")}`,
      run: () => window.open(l.url, "_blank", "noopener,noreferrer"),
    })),
    ...ws.files.map((f) => ({ group: "Files", label: f.name, hint: "File", icon: "doc" as const, run: go(`/library/files?q=${encodeURIComponent(f.name)}`) })),
    ...ws.people.map((p) => ({
      group: "People",
      label: p.name,
      hint: [p.role, p.company].filter(Boolean).join(", ") || "Person",
      icon: "people" as const,
      keywords: `${p.email} ${p.tags.join(" ")}`,
      run: panel({ type: "person", id: p.id }),
    })),
  ];

  const shown = query.trim() ? rank(items, query) : items.filter((i) => i.group === "Create" || i.group === "Go to");
  const active = Math.min(selected, Math.max(0, shown.length - 1));

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (index: number) => {
    const item = shown[index];
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label="Search"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`${styles.box} glass`}>
        <div className={styles.input}>
          <Icon name="search" />
          <input
            autoFocus
            value={query}
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={shown[active] ? `search-${active}` : undefined}
            placeholder="Search projects, tasks, notes, links, people…"
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setSelected(Math.max(0, Math.min(shown.length - 1, active + (e.key === "ArrowDown" ? 1 : -1))));
              } else if (e.key === "Enter") {
                e.preventDefault();
                choose(active);
              }
            }}
          />
          <Kbd>Esc</Kbd>
        </div>
        <ul className={styles.list} id="search-results" role="listbox" ref={list}>
          {shown.length === 0 && <li className={styles.empty}>Nothing matches “{query}”. Try a task key like API-4, a tag, or part of a note.</li>}
          {shown.map((item, i) => (
            <li key={`${item.group}-${i}`} role="presentation">
              {(i === 0 || shown[i - 1].group !== item.group) && <p className={styles.group}>{item.group}</p>}
              <div
                id={`search-${i}`}
                data-index={i}
                role="option"
                aria-selected={i === active}
                className={styles.item}
                onPointerMove={() => i !== active && setSelected(i)}
                onClick={() => choose(i)}
              >
                <span className={styles.icon}>
                  <Icon name={item.icon} size={16} />
                </span>
                <span className={styles.label}>
                  <b>{withCode(item.label)}</b>
                  <small>{item.hint}</small>
                </span>
                <Icon name="go" size={15} />
              </div>
            </li>
          ))}
        </ul>
        <footer className={styles.foot}>
          <span>
            <Kbd>↑↓</Kbd> move
          </span>
          <span>
            <Kbd>↵</Kbd> open
          </span>
          <span>
            <Kbd>?</Kbd> all shortcuts
          </span>
        </footer>
      </div>
    </dialog>
  );
}
