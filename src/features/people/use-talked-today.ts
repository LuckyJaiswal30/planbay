"use client";

import { useWorkspace } from "@/features/workspace/store";
import { today } from "@/lib/dates";

/** Logs a conversation today and clears a follow-up that was due. */
export function useTalkedToday() {
  const { update } = useWorkspace();
  return (id: string) =>
    update(
      (d) => {
        const person = d.people.find((p) => p.id === id);
        if (!person) return;
        person.last_contacted = today();
        if (person.next_follow_up && person.next_follow_up <= today()) person.next_follow_up = null;
        return `Logged a conversation with ${person.name}`;
      },
      { undo: true },
    );
}
