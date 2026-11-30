"use client";

import { useRouter } from "next/navigation";
import type { IconName } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";

export type CreateKind = "block" | "task" | "project" | "event" | "note" | "link" | "person";

/** Everything that can be created from the New menu, the search palette and the keyboard. */
export const CREATE: { kind: CreateKind; label: string; icon: IconName; key?: string }[] = [
  { kind: "block", label: "Plan a block", icon: "planner", key: "B" },
  { kind: "task", label: "New task", icon: "check", key: "T" },
  { kind: "project", label: "New project", icon: "projects", key: "P" },
  { kind: "event", label: "Calendar event", icon: "calendar", key: "E" },
  { kind: "note", label: "New note", icon: "doc", key: "N" },
  { kind: "link", label: "Save a link", icon: "link" },
  { kind: "person", label: "Add a person", icon: "people" },
];

export function useCreate() {
  const { open } = usePanels();
  const router = useRouter();
  return (kind: CreateKind) => (kind === "note" ? router.push("/library?new=1") : open({ type: kind }));
}
