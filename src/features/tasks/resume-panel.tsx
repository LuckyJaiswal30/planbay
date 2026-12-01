"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { Note } from "@/components/ui/layout";
import { Sheet } from "@/components/ui/sheet";
import { useWorkspace } from "@/features/workspace/store";
import { byId, taskKey } from "@/lib/workspace/queries";
import { withCode } from "./text";

/** Asked after finishing a block on a task: the very next step, shown the next time you work on it. */
export function ResumePanel({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const { ws, update } = useWorkspace();
  const task = byId(ws.tasks, taskId);
  const [note, setNote] = useState(task?.resume_note ?? "");
  if (!task) return null;

  const save = () => {
    const text = note.trim();
    update((d) => {
      const row = d.tasks.find((t) => t.id === taskId);
      if (!row) return;
      row.resume_note = text;
      row.resume_at = text ? new Date().toISOString() : null;
      return text ? "Saved where you left off" : undefined;
    });
    onClose();
  };

  return (
    <Sheet
      label="Where did you leave off?"
      onClose={onClose}
      title={
        <>
          Where did you leave off?
          <br />
          <small>
            {taskKey(task, ws.projects)}: {withCode(task.title)}
          </small>
        </>
      }
      footer={
        <>
          <Button onClick={onClose}>Skip</Button>
          <Button variant="primary" onClick={save}>
            Save note
          </Button>
        </>
      }
    >
      <Note>Write the very next step. It shows on the task and on the Now card the next time you work on it.</Note>
      <Field label="Next step">
        <textarea
          data-autofocus
          rows={3}
          maxLength={500}
          value={note}
          placeholder="Next: check the off-by-one in the lexer"
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && save()}
        />
      </Field>
    </Sheet>
  );
}
