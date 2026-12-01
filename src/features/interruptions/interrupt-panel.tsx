"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Segmented } from "@/components/ui/form";
import { Icon, type IconName } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { useWorkspace } from "@/features/workspace/store";
import { minutesNow, today } from "@/lib/dates";
import { byId, taskKey } from "@/lib/workspace/queries";
import { blockAt } from "@/lib/workspace/schedule";
import { INTERRUPT_REASON, type InterruptReason } from "@/lib/workspace/types";
import styles from "./interruptions.module.css";

const ICONS: Record<InterruptReason, IconName> = { message: "mail", meeting: "meeting", person: "people", bug: "flag", other: "dots" };

/** Logs what pulled you away from the current block, what it cost, and where you were on its task. */
export function InterruptPanel({ onClose }: { onClose: () => void }) {
  const { ws, update } = useWorkspace();
  const [block] = useState(() => blockAt(ws.blocks, today(), minutesNow()));
  const task = byId(ws.tasks, block?.task_id);
  const [reason, setReason] = useState<InterruptReason>("message");
  const [minutes, setMinutes] = useState("15");
  const [note, setNote] = useState("");
  const [resume, setResume] = useState(task?.resume_note ?? "");

  const save = () => {
    const at = new Date().toISOString();
    update(
      (d) => {
        d.interruptions.push({
          id: crypto.randomUUID(),
          at,
          reason,
          minutes: Number(minutes),
          block_id: block?.id ?? null,
          task_id: task?.id ?? null,
          note: note.trim(),
          created_at: at,
        });
        const row = task && d.tasks.find((t) => t.id === task.id);
        if (row && resume.trim() !== row.resume_note) Object.assign(row, { resume_note: resume.trim(), resume_at: resume.trim() ? at : null });
        return "Interruption logged";
      },
      { undo: true },
    );
    onClose();
  };

  return (
    <Sheet
      label="Log an interruption"
      onClose={onClose}
      title={
        <>
          Log an interruption
          <br />
          <small>{block ? `During ${block.title}` : "Nothing planned right now"}</small>
        </>
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save}>
            Log it
          </Button>
        </>
      }
    >
      <div className={styles.reasons} role="radiogroup" aria-label="What pulled you away">
        {(Object.keys(INTERRUPT_REASON) as InterruptReason[]).map((r, i) => (
          <button key={r} type="button" role="radio" aria-checked={reason === r} onClick={() => setReason(r)} data-autofocus={i === 0 || undefined}>
            <Icon name={ICONS[r]} size={18} />
            {INTERRUPT_REASON[r]}
          </button>
        ))}
      </div>
      <Field label="Focus it cost" hint="Getting back into code takes 10 to 15 minutes on average, so 15 is a fair guess.">
        <Segmented
          label="Focus it cost"
          value={minutes}
          onChange={setMinutes}
          options={["5", "15", "30", "60"].map((m) => ({ value: m, label: m === "60" ? "1 hour" : `${m} min` }))}
        />
      </Field>
      <Field label="Note">
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Optional, like who or what it was" />
      </Field>
      {task && task.status !== "done" && (
        <Field label={`Where you left off on ${taskKey(task, ws.projects)}`} hint="So getting back into it takes seconds">
          <textarea rows={2} maxLength={500} value={resume} onChange={(e) => setResume(e.target.value)} placeholder="Next: check the off-by-one in the lexer" />
        </Field>
      )}
    </Sheet>
  );
}
