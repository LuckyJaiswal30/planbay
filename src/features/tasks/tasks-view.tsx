"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { pillSelectClass, SearchField, Segmented } from "@/components/ui/form";
import { Toolbar } from "@/components/ui/layout";
import { usePanels, useOpenFromUrl } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { today } from "@/lib/dates";
import { download, toCsv } from "@/lib/download";
import { counted } from "@/lib/names";
import { byId, doneOn, isOverdue, taskKey } from "@/lib/workspace/queries";
import { PRIORITY, TASK_STATUS } from "@/lib/workspace/types";
import { Board } from "./board";
import { TaskTable } from "./task-table";

export function TasksView() {
  const { ws, notify } = useWorkspace();
  const { open } = usePanels();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [priority, setPriority] = useState("");
  const view = params.get("view") === "list" ? "list" : "board";
  useOpenFromUrl(ws.tasks, (id) => ({ type: "task", id }));

  const needle = query.trim().toLowerCase();
  const visible = ws.tasks.filter(
    (t) =>
      (!projectFilter || (projectFilter === "none" ? !t.project_id : t.project_id === projectFilter)) &&
      (!priority || t.priority === priority) &&
      (!needle || `${t.title} ${taskKey(t, ws.projects)} ${t.labels.join(" ")} ${t.notes}`.toLowerCase().includes(needle)),
  );
  const projectId = projectFilter && projectFilter !== "none" ? projectFilter : null;

  const open_ = ws.tasks.filter((t) => t.status !== "done");
  const late = open_.filter((t) => isOverdue(t)).length;
  const inReview = ws.tasks.filter((t) => t.status === "review").length;

  const exportCsv = () => {
    const rows = visible.map((t) => [
      taskKey(t, ws.projects),
      t.title,
      byId(ws.projects, t.project_id)?.name ?? "",
      TASK_STATUS[t.status],
      PRIORITY[t.priority],
      t.due,
      t.estimate_min,
      t.labels.join(" "),
      doneOn(t),
    ]);
    download(`shipdeck-tasks-${today()}.csv`, toCsv([["Key", "Title", "Project", "Status", "Priority", "Due", "Estimate (min)", "Labels", "Done"], ...rows]), "text/csv");
    notify(`Exported ${counted(visible.length, "task")}`);
  };

  return (
    <>
      <PageHeader title="Tasks" sub={`${open_.length} open, ${inReview} in review, ${late ? `${late} late` : "nothing late"}.`}>
        <Button icon="download" onClick={exportCsv}>
          Export
        </Button>
        <Button variant="primary" icon="plus" onClick={() => open({ type: "task", draft: { project_id: projectId } })}>
          New task
        </Button>
      </PageHeader>
      <Toolbar
        end={
          <Segmented
            label="View"
            value={view}
            onChange={(v) => router.replace(v === "list" ? `${path}?view=list` : path, { scroll: false })}
            options={[
              { value: "board", label: "Board", icon: "tasks" },
              { value: "list", label: "List", icon: "list" },
            ]}
          />
        }
      >
        <SearchField value={query} onChange={setQuery} label="Search tasks" placeholder="Search tasks, keys, labels" />
        <select className={pillSelectClass} value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Project">
          <option value="">All projects</option>
          {ws.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.key})
            </option>
          ))}
          <option value="none">No project</option>
        </select>
        <select className={pillSelectClass} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
          <option value="">Any priority</option>
          {Object.entries(PRIORITY).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Toolbar>
      {view === "board" ? <Board tasks={visible} projectId={projectId} /> : <TaskTable tasks={visible} />}
    </>
  );
}
