"use client";

import { Chip, Tag } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { CommitInput, CommitTextarea, Field, FieldRow, Segmented, TagInput } from "@/components/ui/form";
import { Meta, MiniList, Note, Row, SectionLabel } from "@/components/ui/layout";
import { Sheet } from "@/components/ui/sheet";
import { Missing, usePanels } from "@/features/panels/panels";
import { useEditable } from "@/features/panels/use-editable";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, dueLabel, formatDate, formatDuration, formatTime, timeAgo, today } from "@/lib/dates";
import { lowerFirst } from "@/lib/names";
import { adjusted, calibration, describeFactor, loggedMinutes, planLength } from "@/lib/workspace/insights";
import { byId, newTask, taskKey } from "@/lib/workspace/queries";
import { BLOCK_STATUS, PRIORITY, TASK_STATUS, TASK_STATUSES, type Priority, type Task } from "@/lib/workspace/types";
import { withCode } from "./text";
import { useMoveTask } from "./use-move-task";

const ESTIMATES = [15, 30, 45, 60, 90, 120, 180, 240, 360, 480];

export function TaskPanel({ id, draft, onClose }: { id?: string; draft?: Partial<Task>; onClose: () => void }) {
  const { ws, update } = useWorkspace();
  const { open } = usePanels();
  const move = useMoveTask();
  const { value: task, set, isNew, missing } = useEditable("tasks", id, () => newTask(ws, draft));

  if (missing)
    return (
      <Sheet title="Task" side onClose={onClose}>
        <Missing what="task" onClose={onClose} />
      </Sheet>
    );

  const project = byId(ws.projects, task.project_id);
  const { factor } = calibration(ws);
  const logged = isNew ? 0 : loggedMinutes(ws, task.id);
  const realistic = task.estimate_min && factor && Math.abs(factor - 1) > 0.1 ? adjusted(task.estimate_min, factor) : null;
  const planned = ws.blocks.filter((b) => b.task_id === task.id).sort((a, b) => a.date.localeCompare(b.date) || a.start_min - b.start_min);
  const title = isNew ? "New task" : task.title;

  const create = () => {
    const clean = task.title.trim();
    if (!clean) return;
    update(
      (d) => {
        d.tasks.push({ ...task, title: clean, done_at: task.status === "done" ? new Date().toISOString() : null });
        return `Added ${taskKey(task, d.projects)}: ${clean}`;
      },
      { undo: true },
    );
    onClose();
  };

  const remove = () => {
    update(
      (d) => {
        d.tasks = d.tasks.filter((t) => t.id !== task.id);
        d.blocks.forEach((b) => b.task_id === task.id && (b.task_id = null));
        return `Deleted ${task.title}`;
      },
      { undo: true },
    );
    onClose();
  };

  return (
    <Sheet
      side
      label={title}
      onClose={onClose}
      title={
        <>
          {isNew ? title : withCode(title)}
          <br />
          <small>
            <code>{taskKey(task, ws.projects)}</code>
            {project && `, ${project.name}`}
          </small>
        </>
      }
      footer={
        isNew ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={create} disabled={!task.title.trim()}>
              Add task
            </Button>
          </>
        ) : (
          <>
            <Button icon="trash" variant="danger" onClick={remove}>
              Delete
            </Button>
            {task.status !== "done" && (
              <Button
                icon="planner"
                onClick={() => open({ type: "block", draft: { title: task.title, task_id: task.id, project_id: task.project_id, dur_min: planLength(ws, task, factor) } })}
              >
                Plan time for it
              </Button>
            )}
          </>
        )
      }
    >
      <Field label="Task">
        {isNew ? (
          <input
            value={task.title}
            onChange={(e) => set({ title: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="Fix the flaky fuzz seed"
            maxLength={300}
            data-autofocus
          />
        ) : (
          <CommitInput value={task.title} onCommit={(v) => v.trim() && set({ title: v.trim() })} maxLength={300} />
        )}
      </Field>

      {!isNew && task.status !== "done" && (
        <Field label="Where you left off" hint={task.resume_at ? `Written ${timeAgo(task.resume_at)}` : "The very next step, so coming back takes seconds"}>
          <CommitTextarea
            value={task.resume_note}
            onCommit={(v) => set({ resume_note: v.trim(), resume_at: v.trim() ? new Date().toISOString() : null })}
            rows={2}
            maxLength={500}
            placeholder="Next: check the off-by-one in the lexer"
          />
        </Field>
      )}

      {!isNew && (
        <Meta
          items={[
            [
              "Due",
              task.due
                ? formatDate(task.due, { weekday: "short", day: "numeric", month: "short" }) + (task.status === "done" ? "" : ` (${lowerFirst(dueLabel(task.due))})`)
                : "No date",
            ],
            [
              "Priority",
              <Tag key="p" tone={task.priority === "urgent" ? "bad" : task.priority === "high" ? "warn" : undefined}>
                {PRIORITY[task.priority]}
              </Tag>,
            ],
            ...(task.done_at ? ([["Finished", formatDate(new Date(task.done_at), { day: "numeric", month: "short", year: "numeric" })]] as [string, string][]) : []),
          ]}
        />
      )}

      <SectionLabel>Where it is</SectionLabel>
      <Segmented
        label="Status"
        small
        value={task.status}
        onChange={(status) => (isNew ? set({ status }) : move(task.id, status))}
        options={TASK_STATUSES.map((s) => ({ value: s, label: TASK_STATUS[s] }))}
      />

      <FieldRow>
        <Field label="Project">
          <select value={task.project_id ?? ""} onChange={(e) => set({ project_id: e.target.value || null })}>
            <option value="">No project</option>
            {ws.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.key})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Priority">
          <select value={task.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
            {Object.entries(PRIORITY).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </FieldRow>
      <FieldRow>
        <Field label="Due">
          <input type="date" value={task.due ?? ""} onChange={(e) => set({ due: e.target.value || null })} />
        </Field>
        <Field label="Estimate">
          <select value={task.estimate_min ?? ""} onChange={(e) => set({ estimate_min: e.target.value ? Number(e.target.value) : null })}>
            <option value="">None</option>
            {ESTIMATES.map((m) => (
              <option key={m} value={m}>
                {m < 60 ? `${m} min` : `${m / 60} h`}
              </option>
            ))}
          </select>
        </Field>
      </FieldRow>
      {(logged > 0 || realistic) && (
        <Note>
          {logged > 0 && (task.estimate_min ? `Logged ${formatDuration(logged)} of ${formatDuration(task.estimate_min)}. ` : `Logged ${formatDuration(logged)} so far. `)}
          {realistic && (
            <>
              {describeFactor(factor!)}, so plan about <b>{formatDuration(realistic)}</b>.
            </>
          )}
        </Note>
      )}
      <Row>
        <Chip onClick={() => set({ due: today() })}>Today</Chip>
        <Chip onClick={() => set({ due: addDays(today(), 1) })}>Tomorrow</Chip>
        <Chip onClick={() => set({ due: addDays(today(), 7) })}>In a week</Chip>
        {task.due && <Chip onClick={() => set({ due: null })}>Clear date</Chip>}
      </Row>
      <TagInput label="Labels" value={task.labels} onChange={(labels) => set({ labels })} placeholder="bug, ui, docs" />
      <Field label="Notes">
        {isNew ? (
          <textarea value={task.notes} onChange={(e) => set({ notes: e.target.value })} rows={5} placeholder="Context, links, what done looks like" />
        ) : (
          <CommitTextarea value={task.notes} onCommit={(notes) => set({ notes })} rows={5} placeholder="Context, links, what done looks like" />
        )}
      </Field>
      {!isNew && (
        <>
          <SectionLabel>Planned time</SectionLabel>
          <MiniList
            empty="No time planned yet."
            items={planned.map((b) => ({
              id: b.id,
              start: formatDate(b.date, { weekday: "short", day: "numeric", month: "short" }),
              title: `${formatTime(b.start_min)}–${formatTime(b.start_min + b.dur_min)}`,
              end: <Tag tone={b.status === "done" ? "solid" : undefined}>{BLOCK_STATUS[b.status]}</Tag>,
              onClick: () => open({ type: "block", id: b.id }),
            }))}
          />
        </>
      )}
    </Sheet>
  );
}
