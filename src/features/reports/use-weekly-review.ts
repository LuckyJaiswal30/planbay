"use client";

import { useRouter } from "next/navigation";
import { useWorkspace } from "@/features/workspace/store";
import { today } from "@/lib/dates";
import { REVIEW_TAG, reviewTitle, reviewWeek, writeReview } from "@/lib/workspace/review";

/** Writes this week's review into the Library, or opens it if it's already there. */
export function useWeeklyReview() {
  const { ws, update } = useWorkspace();
  const router = useRouter();
  return () => {
    const week = reviewWeek(today(), ws.profile.week_start);
    const existing = ws.notes.find((n) => n.tags.includes(REVIEW_TAG) && n.title === reviewTitle(week));
    if (existing) return router.push(`/library?note=${existing.id}`);
    const { title, body } = writeReview(ws, week);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    update(
      (d) => {
        d.notes.unshift({ id, title, body, project_id: null, pinned: false, tags: [REVIEW_TAG], created_at: now, updated_at: now });
        return "Weekly review written to your Library";
      },
      { undo: true, log: { kind: "note", text: `Wrote ${title}`, href: `/library?note=${id}` } },
    );
    router.push(`/library?note=${id}`);
  };
}
