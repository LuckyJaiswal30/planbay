"use client";

import { Meter, Tag } from "@/components/ui/badges";
import { Button, buttonClass } from "@/components/ui/button";
import { CommitInput, CommitTextarea, Field, FieldRow, FormMessage, TagInput } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { MiniList, Note, Row, SectionLabel, Tiles } from "@/components/ui/layout";
import { Sheet } from "@/components/ui/sheet";
import { Missing, usePanels } from "@/features/panels/panels";
import { useEditable } from "@/features/panels/use-editable";
import { useNow } from "@/features/planner/use-now";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { dueLabel, formatDate, formatHours, formatTime, relativeDay } from "@/lib/dates";
import { lowerFirst } from "@/lib/names";
import { KEY_PATTERN, newProject, projectStats, suggestKey } from "@/lib/workspace/projects";
import { PROJECT_STATUS, STAGES, TASK_STATUS, type Project, type ProjectStatus } from "@/lib/workspace/types";
import styles from "./projects.module.css";

const PROJECT_COLUMNS = ["tasks", "blocks", "events", "notes", "links", "files"] as const;

export function ProjectPanel({ id, draft, onClose }: { id?: string; draft?: Partial<Project>; onClose: () => void }) {
  const { ws, update } = useWorkspace();
  const { open } = usePanels();
  const now = useNow();
  const { value: p, set, isNew, missing } = useEditable("projects", id, () => newProject(ws, draft));

  if (missing)
    return (
      <Sheet title="Project" side onClose={onClose}>
        <Missing what="project" onClose={onClose} />
      </Sheet>
    );

  const taken = ws.projects.filter((x) => x.id !== p.id).map((x) => x.key);
  const keyValid = KEY_PATTERN.test(p.key) && !taken.includes(p.key);
  const stats = projectStats(p, ws);
  const taskPct = stats.total ? Math.round((stats.done / stats.total) * 100) : null;
  const suggested = taskPct === null ? null : Math.round(taskPct / 5) * 5;
  const openTasks = ws.tasks.filter((t) => t.project_id === p.id && t.status !== "done").slice(0, 8);
  const upcoming = ws.blocks
    .filter((b) => b.project_id === p.id && b.status !== "done" && (b.date > now.date || (b.date === now.date && b.start_min + b.dur_min > now.minute)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_min - b.start_min)
    .slice(0, 4);

  const setStage = (stage: number) =>
    update(
      (d) => {
        const row = d.projects.find((x) => x.id === p.id)!;
        row.stage = stage;
        row.progress = Math.max(row.progress, Math.min(100, stage * 25));
        if (stage === STAGES.length - 1 && row.progress === 100) row.status = "shipped";
        return `${row.name} is at ${STAGES[stage]}`;
      },
      { undo: true, log: { kind: "stage", text: `${p.name} moved to ${STAGES[stage]}`, href: `/projects?open=${p.id}` } },
    );

  const create = () => {
    const name = p.name.trim();
    if (!name) return;
    const key = keyValid ? p.key : suggestKey(name, taken);
    update(
      (d) => {
        d.projects.push({ ...p, name, key });
        return `Created ${name} (${key})`;
      },
      { undo: true, log: { kind: "project", text: `New project: ${name}`, href: "/projects" } },
    );
    onClose();
  };

  const remove = () => {
    update(
      (d) => {
        d.projects = d.projects.filter((x) => x.id !== p.id);
        PROJECT_COLUMNS.forEach((c) => d[c].forEach((row) => row.project_id === p.id && (row.project_id = null)));
        return `Deleted ${p.name}. Its tasks and notes were kept.`;
      },
      { undo: true },
    );
    onClose();
  };

  const url = (field: "repo_url" | "live_url", label: string, placeholder: string) => (
    <Field label={label}>
      {isNew ? (
        <input type="url" value={p[field] ?? ""} onChange={(e) => set({ [field]: e.target.value.trim() || null })} placeholder={placeholder} />
      ) : (
        <CommitInput type="url" value={p[field] ?? ""} onCommit={(v) => set({ [field]: v.trim() || null })} placeholder={placeholder} />
      )}
    </Field>
  );

  return (
    <Sheet
      side
      label={isNew ? "New project" : p.name}
      onClose={onClose}
      title={
        <>
          {isNew ? "New project" : p.name}
          <br />
          <small>{isNew ? "Projects group tasks, time and notes" : `${p.key}, ${PROJECT_STATUS[p.status].toLowerCase()}`}</small>
        </>
      }
      footer={
        isNew ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={create} disabled={!p.name.trim()}>
              Create project
            </Button>
          </>
        ) : (
          <>
            <Button
              icon="trash"
              variant="danger"
              onClick={() =>
                open({
                  type: "confirm",
                  title: `Delete ${p.name}?`,
                  body: "Its tasks, time blocks and notes stay, without a project.",
                  confirm: "Delete project",
                  danger: true,
                  run: remove,
                })
              }
            >
              Delete
            </Button>
            <Button icon="plus" onClick={() => open({ type: "task", draft: { project_id: p.id } })}>
              Add task
            </Button>
          </>
        )
      }
    >
      {!isNew && (
        <Tiles
          items={[
            ["Progress", `${p.progress}%`],
            ["Open tasks", stats.open],
            ["Focus done", formatHours(stats.focus)],
          ]}
        />
      )}
      <FieldRow>
        <Field label="Name">
          {isNew ? (
            <input
              value={p.name}
              onChange={(e) => set({ name: e.target.value, key: p.key && keyValid ? p.key : suggestKey(e.target.value, taken) })}
              onKeyDown={(e) => e.key === "Enter" && create()}
              placeholder="Command Gate"
              maxLength={120}
              data-autofocus
            />
          ) : (
            <CommitInput value={p.name} onCommit={(v) => v.trim() && set({ name: v.trim() })} maxLength={120} />
          )}
        </Field>
        <Field label="Key" hint="Prefix for task numbers">
          <input
            value={p.key}
            placeholder="GATE"
            aria-invalid={!keyValid && p.key !== ""}
            onChange={(e) => {
              const key = e.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(0, 6);
              if (isNew || (KEY_PATTERN.test(key) && !taken.includes(key))) set({ key });
            }}
          />
        </Field>
      </FieldRow>
      {!keyValid && p.key !== "" && <FormMessage tone="error">Keys are 2 to 6 capital letters or digits, start with a letter, and must be unique.</FormMessage>}

      <Field label="What it is">
        {isNew ? (
          <textarea value={p.description} onChange={(e) => set({ description: e.target.value })} rows={3} placeholder="One or two lines on what this is and why it matters." />
        ) : (
          <CommitTextarea value={p.description} onCommit={(description) => set({ description })} rows={3} placeholder="One or two lines on what this is and why it matters." />
        )}
      </Field>

      <SectionLabel>Stage</SectionLabel>
      <ol className={styles.steps}>
        {STAGES.map((name, i) => (
          <li key={name} data-state={i < p.stage ? "done" : i === p.stage ? "now" : undefined}>
            <button type="button" aria-pressed={i === p.stage} onClick={() => (isNew ? set({ stage: i }) : setStage(i))}>
              <span>{i < p.stage ? <Icon name="check" size={12} /> : i + 1}</span>
              {name}
            </button>
          </li>
        ))}
      </ol>

      <FieldRow>
        <Field label="Status">
          <select value={p.status} onChange={(e) => set({ status: e.target.value as ProjectStatus })}>
            {Object.entries(PROJECT_STATUS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Target date">
          <input type="date" value={p.due ?? ""} onChange={(e) => set({ due: e.target.value || null })} />
        </Field>
      </FieldRow>
      <Field
        label={`Progress: ${p.progress}%`}
        hint={
          suggested !== null && (
            <>
              {stats.done} of {stats.total} tasks done is {taskPct}%.
              {suggested !== p.progress && (
                <button type="button" className={styles.match} onClick={() => set({ progress: suggested })}>
                  Match tasks
                </button>
              )}
            </>
          )
        }
      >
        <input type="range" min={0} max={100} step={5} value={p.progress} onChange={(e) => set({ progress: Number(e.target.value) })} />
      </Field>
      <FieldRow>
        {url("repo_url", "Repository", "https://github.com/…")}
        {url("live_url", "Live site", "https://…")}
      </FieldRow>
      <TagInput label="Stack and tags" value={p.tags} onChange={(tags) => set({ tags })} placeholder="TypeScript, Next.js" />

      {!isNew && (
        <>
          {(p.repo_url || p.live_url) && (
            <Row>
              {p.repo_url && (
                <a className={buttonClass({ size: "sm" })} href={p.repo_url} target="_blank" rel="noopener noreferrer">
                  <Icon name="repo" size={15} /> Repository
                </a>
              )}
              {p.live_url && (
                <a className={buttonClass({ size: "sm" })} href={p.live_url} target="_blank" rel="noopener noreferrer">
                  <Icon name="external" size={15} /> Live site
                </a>
              )}
            </Row>
          )}
          <SectionLabel>Open tasks</SectionLabel>
          <MiniList
            empty="No open tasks."
            items={openTasks.map((t) => ({
              id: t.id,
              start: `${p.key}-${t.number}`,
              title: withCode(t.title),
              end: <Tag>{TASK_STATUS[t.status]}</Tag>,
              onClick: () => open({ type: "task", id: t.id }),
            }))}
          />
          <SectionLabel>Coming up</SectionLabel>
          <MiniList
            empty="Nothing planned. Plan time from any of its tasks."
            items={upcoming.map((b) => ({
              id: b.id,
              start: formatDate(b.date, { weekday: "short", day: "numeric" }),
              title: withCode(b.title),
              end: formatTime(b.start_min),
              onClick: () => open({ type: "block", id: b.id }),
            }))}
          />
          {p.due && (
            <Note>
              Target {formatDate(p.due, { day: "numeric", month: "long" })}, {lowerFirst(p.due < now.date ? dueLabel(p.due) : relativeDay(p.due))}
            </Note>
          )}
          <Meter value={stats.done} max={Math.max(1, stats.total)} label={`${stats.done} of ${stats.total} tasks done`} />
        </>
      )}
    </Sheet>
  );
}
