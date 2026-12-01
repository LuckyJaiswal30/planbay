"use client";

import { EventPanel } from "@/features/calendar/event-panel";
import { InterruptPanel } from "@/features/interruptions/interrupt-panel";
import { LinkPanel } from "@/features/library/link-panel";
import { PersonPanel } from "@/features/people/person-panel";
import { SearchPalette } from "@/features/search/search-palette";
import { ShortcutsSheet, useShortcuts } from "@/features/search/shortcuts";
import { BlockPanel } from "@/features/planner/block-panel";
import { ProjectPanel } from "@/features/projects/project-panel";
import { ResumePanel } from "@/features/tasks/resume-panel";
import { TaskPanel } from "@/features/tasks/task-panel";
import { ConfirmPanel, usePanels } from "./panels";

/** Renders whichever panel is open and listens for the global keyboard shortcuts. */
export function PanelHost() {
  const { panel, close } = usePanels();
  useShortcuts();
  if (!panel) return null;
  const key = "id" in panel && panel.id ? panel.id : `new-${panel.type}`;
  switch (panel.type) {
    case "task":
      return <TaskPanel key={key} id={panel.id} draft={panel.draft} onClose={close} />;
    case "block":
      return <BlockPanel key={key} id={panel.id} draft={panel.draft} onClose={close} />;
    case "event":
      return <EventPanel key={key} id={panel.id} draft={panel.draft} onClose={close} />;
    case "link":
      return <LinkPanel key={key} id={panel.id} draft={panel.draft} onClose={close} />;
    case "person":
      return <PersonPanel key={key} id={panel.id} draft={panel.draft} onClose={close} />;
    case "project":
      return <ProjectPanel key={key} id={panel.id} draft={panel.draft} onClose={close} />;
    case "resume":
      return <ResumePanel key={panel.taskId} taskId={panel.taskId} onClose={close} />;
    case "interrupt":
      return <InterruptPanel onClose={close} />;
    case "search":
      return <SearchPalette onClose={close} />;
    case "shortcuts":
      return <ShortcutsSheet onClose={close} />;
    case "confirm":
      return <ConfirmPanel panel={panel} onClose={close} />;
  }
}
