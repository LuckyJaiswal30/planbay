"use client";

import { Chip } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { CommitInput, CommitTextarea, Field, FieldRow, Segmented, Stepper } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Row, SectionLabel } from "@/components/ui/layout";
import { Sheet } from "@/components/ui/sheet";
import { Missing, usePanels } from "@/features/panels/panels";
import { useEditable } from "@/features/panels/use-editable";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { addDays, formatDate, formatDuration, formatTime, minutesNow, parseTime, today } from "@/lib/dates";
import { newBlock } from "@/lib/workspace/blocks";
import { byId } from "@/lib/workspace/queries";
import { nextFreeSlot } from "@/lib/workspace/rollover";
import { settle } from "@/lib/workspace/schedule";
import { BLOCK_KIND, BLOCK_STATUS, type Block, type BlockKind, type BlockStatus } from "@/lib/workspace/types";
import styles from "./planner.module.css";

const KINDS = Object.keys(BLOCK_KIND) as BlockKind[];

const pushedNote = (count: number) => (count ? `, ${count} later ${count === 1 ? "block" : "blocks"} moved` : "");

export function BlockPanel({ id, draft, onClose }: { id?: string; draft?: Partial<Block>; onClose: () => void }) {
  const { ws, update } = useWorkspace();
  const { open } = usePanels();
  const day = { start: ws.profile.day_start, end: ws.profile.day_end };
  /** A new block starts in the first free time unless the draft says when. */
  const fresh = () => {
    const slot = draft?.start_min === undefined ? nextFreeSlot(ws.blocks, draft?.dur_min ?? 60, draft?.date ?? today(), { today: today(), now: minutesNow(), ...day }) : null;
    return newBlock({ date: today(), ...draft, ...slot }, day);
  };
  const { value: b, set, isNew, missing } = useEditable("blocks", id, fresh);

  if (missing)
    return (
      <Sheet title="Block" side onClose={onClose}>
        <Missing what="block" onClose={onClose} />
      </Sheet>
    );

  const project = byId(ws.projects, b.project_id);
  const task = byId(ws.tasks, b.task_id);
  const openTasks = ws.tasks.filter((t) => t.status !== "done" && (!b.project_id || t.project_id === b.project_id));
  const earlier = ws.blocks.filter((x) => x.date === b.date && x.id !== b.id && x.start_min < b.start_min).sort((x, y) => y.start_min - x.start_min);

  /** Changes the time or day and lets later blocks make room. New blocks just keep the draft. */
  const reschedule = (patch: Partial<Block>, message: string) => {
    if (isNew) return set(patch);
    update(
      (d) => {
        const row = d.blocks.find((x) => x.id === b.id)!;
        Object.assign(row, patch);
        return message + pushedNote(settle(d.blocks, row, day).length);
      },
      { undo: true },
    );
  };

  const create = () => {
    const title = b.title.trim() || (byId(ws.tasks, b.task_id)?.title ?? "");
    if (!title) return;
    update(
      (d) => {
        const row = { ...b, title };
        d.blocks.push(row);
        const pushed = settle(d.blocks, row, day).length;
        return `Planned ${title} for ${formatDate(row.date, { weekday: "short" })} ${formatTime(row.start_min)}${pushedNote(pushed)}`;
      },
      { undo: true },
    );
    onClose();
  };

  const remove = () => {
    update(
      (d) => {
        d.blocks = d.blocks.filter((x) => x.id !== b.id);
        d.blocks.forEach((x) => x.after_id === b.id && (x.after_id = null));
        return `Removed ${b.title}`;
      },
      { undo: true },
    );
    onClose();
  };

  const copyToNextDay = () => {
    const date = addDays(b.date, 1);
    update(
      (d) => {
        const copy: Block = { ...b, id: crypto.randomUUID(), date, status: "planned", after_id: null, created_at: new Date().toISOString() };
        d.blocks.push(copy);
        settle(d.blocks, copy, day);
        return `Copied to ${formatDate(date, { weekday: "long" })}`;
      },
      { undo: true },
    );
  };

  const setStatus = (status: BlockStatus) =>
    update(
      (d) => {
        d.blocks.find((x) => x.id === b.id)!.status = status;
      },
      status === "done" ? { log: { kind: "done", text: `Finished ${b.title}`, href: "/planner" } } : undefined,
    );

  return (
    <Sheet
      side
      label={isNew ? "Plan a block" : b.title}
      onClose={onClose}
      title={
        <>
          {isNew ? "Plan a block" : b.title}
          <br />
          <small>
            {formatDate(b.date, { weekday: "short", day: "numeric", month: "short" })}
            {project && `, ${project.name}`}
          </small>
        </>
      }
      footer={
        isNew ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={create} disabled={!b.title.trim() && !b.task_id}>
              Add to planner
            </Button>
          </>
        ) : (
          <>
            <Button icon="trash" variant="danger" onClick={remove}>
              Remove
            </Button>
            <Button icon="copy" onClick={copyToNextDay}>
              Copy to next day
            </Button>
            {b.task_id && (
              <Button icon="check" onClick={() => open({ type: "task", id: b.task_id! })}>
                Open task
              </Button>
            )}
          </>
        )
      }
    >
      <div className={styles.timeHero}>
        <span>
          <Icon name={b.kind} size={15} /> {BLOCK_KIND[b.kind]}
        </span>
        <b>
          {formatTime(b.start_min)}–{formatTime(b.start_min + b.dur_min)}
        </b>
        <small>{formatDuration(b.dur_min)}</small>
      </div>

      <Field label="What are you doing">
        {isNew ? (
          <input
            value={b.title}
            onChange={(e) => set({ title: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="Deep work on the parser"
            maxLength={200}
            data-autofocus
          />
        ) : (
          <CommitInput value={b.title} onCommit={(v) => v.trim() && set({ title: v.trim() })} maxLength={200} />
        )}
      </Field>

      <SectionLabel>Kind</SectionLabel>
      <Row>
        {KINDS.map((k) => (
          <Chip key={k} pressed={b.kind === k} onClick={() => set({ kind: k })}>
            <Icon name={k} size={14} />
            {BLOCK_KIND[k]}
          </Chip>
        ))}
      </Row>

      <SectionLabel>Time</SectionLabel>
      <FieldRow>
        <Field label="Day">
          <input
            type="date"
            value={b.date}
            onChange={(e) => e.target.value && reschedule({ date: e.target.value }, `Moved to ${formatDate(e.target.value, { weekday: "long" })}`)}
          />
        </Field>
        <Field label="Starts">
          <input
            type="time"
            step={900}
            value={formatTime(b.start_min)}
            onChange={(e) => {
              if (!e.target.value) return;
              const start = Math.max(day.start, Math.min(day.end - b.dur_min, parseTime(e.target.value)));
              reschedule({ start_min: start }, `Starts at ${formatTime(start)}`);
            }}
          />
        </Field>
      </FieldRow>
      <Stepper
        label="Length"
        value={formatDuration(b.dur_min)}
        step={15}
        onStep={(delta) => {
          const dur = b.dur_min + delta;
          if (dur >= 15 && b.start_min + dur <= day.end) reschedule({ dur_min: dur }, `${Math.abs(delta)} minutes ${delta > 0 ? "longer" : "shorter"}`);
        }}
      />

      {!isNew && (
        <>
          <SectionLabel>Status</SectionLabel>
          <Segmented
            label="Status"
            small
            value={b.status}
            onChange={setStatus}
            options={Object.entries(BLOCK_STATUS).map(([value, label]) => ({ value: value as BlockStatus, label }))}
          />
          {task && task.status !== "done" && (
            <Field label="Where you left off" hint={<>Saved on {withCode(task.title)}, and shown the next time you work on it</>}>
              <CommitTextarea
                value={task.resume_note}
                onCommit={(v) =>
                  update((d) => {
                    const row = d.tasks.find((t) => t.id === task.id);
                    if (!row) return;
                    row.resume_note = v.trim();
                    row.resume_at = v.trim() ? new Date().toISOString() : null;
                  })
                }
                rows={2}
                maxLength={500}
                placeholder="Next: check the off-by-one in the lexer"
              />
            </Field>
          )}
        </>
      )}

      <SectionLabel>Links</SectionLabel>
      <FieldRow>
        <Field label="Project">
          <select value={b.project_id ?? ""} onChange={(e) => set({ project_id: e.target.value || null })}>
            <option value="">No project</option>
            {ws.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Task">
          <select value={b.task_id ?? ""} onChange={(e) => set({ task_id: e.target.value || null })}>
            <option value="">No task</option>
            {openTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </Field>
      </FieldRow>
      <Field label="Follows" hint="When the earlier block runs late, this one moves with it.">
        <select value={b.after_id ?? ""} onChange={(e) => set({ after_id: e.target.value || null })}>
          <option value="">Doesn&apos;t follow anything</option>
          {earlier.map((x) => (
            <option key={x.id} value={x.id}>
              {formatTime(x.start_min)} {x.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Notes">
        {isNew ? (
          <textarea value={b.notes} onChange={(e) => set({ notes: e.target.value })} rows={3} placeholder="What does done look like?" />
        ) : (
          <CommitTextarea value={b.notes} onCommit={(notes) => set({ notes })} rows={3} placeholder="What does done look like?" />
        )}
      </Field>
    </Sheet>
  );
}
