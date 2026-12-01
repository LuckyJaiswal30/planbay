"use client";

import { useSearchParams } from "next/navigation";
import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import type { Block, CalEvent, LinkItem, Person, Project, Task } from "@/lib/workspace/types";

/** Every dialog and drawer the app can open. Add a case here and in <PanelHost> for a new one. */
export type Panel =
  | { type: "task"; id?: string; draft?: Partial<Task> }
  | { type: "block"; id?: string; draft?: Partial<Block> }
  | { type: "event"; id?: string; draft?: Partial<CalEvent> }
  | { type: "link"; id?: string; draft?: Partial<LinkItem> }
  | { type: "person"; id?: string; draft?: Partial<Person> }
  | { type: "resume"; taskId: string }
  | { type: "interrupt" }
  | { type: "search" }
  | { type: "shortcuts" }
  | { type: "project"; id?: string; draft?: Partial<Project> }
  | { type: "confirm"; title: string; body: string; confirm: string; danger?: boolean; run: () => void };

type Panels = { panel: Panel | null; open: (panel: Panel) => void; close: () => void };

const PanelsContext = createContext<Panels | null>(null);

export function PanelsProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  return <PanelsContext value={{ panel, open: setPanel, close: () => setPanel(null) }}>{children}</PanelsContext>;
}

export function usePanels() {
  const panels = use(PanelsContext);
  if (!panels) throw new Error("usePanels must be used inside <PanelsProvider>.");
  return panels;
}

export function Missing({ what, onClose }: { what: string; onClose: () => void }) {
  return (
    <Empty icon="search" title={`This ${what} no longer exists`}>
      <p>It may have been deleted on another device.</p>
      <Button onClick={onClose}>Close</Button>
    </Empty>
  );
}

export function ConfirmPanel({ panel, onClose }: { panel: Extract<Panel, { type: "confirm" }>; onClose: () => void }) {
  return (
    <Sheet
      title={panel.title}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} data-autofocus>
            Cancel
          </Button>
          <Button
            variant={panel.danger ? "danger-primary" : "primary"}
            onClick={() => {
              onClose();
              panel.run();
            }}
          >
            {panel.confirm}
          </Button>
        </>
      }
    >
      <p>{panel.body}</p>
    </Sheet>
  );
}

/** Opens a row's panel when the page is visited with ?open=<id>, as links from notifications and search do. */
export function useOpenFromUrl(rows: { id: string }[], toPanel: (id: string) => Panel) {
  const { open } = usePanels();
  const params = useSearchParams();
  const handled = useRef<string | null>(null);
  const id = params.get("open");
  useEffect(() => {
    if (!id || handled.current === id || !rows.some((r) => r.id === id)) return;
    handled.current = id;
    open(toPanel(id));
  });
}
