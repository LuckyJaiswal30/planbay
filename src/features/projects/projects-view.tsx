"use client";

import { useState } from "react";
import { Chip, Meter, Ring, Tag } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, Empty, PageHeader } from "@/components/ui/card";
import { pillSelectClass, SearchField } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Toolbar } from "@/components/ui/layout";
import { useOpenFromUrl, usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { dueLabel, formatHours, today } from "@/lib/dates";
import { cx } from "@/lib/cx";
import { download, toCsv } from "@/lib/download";
import { counted } from "@/lib/names";
import { projectStats } from "@/lib/workspace/projects";
import { PROJECT_STATUS, STAGES, type Project, type ProjectStatus } from "@/lib/workspace/types";
import styles from "./projects.module.css";
import { StageDots } from "./stage-dots";

type Order = "due" | "progress" | "name" | "recent";

const ORDER: Record<Order, (a: Project, b: Project) => number> = {
  due: (a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"),
  progress: (a, b) => b.progress - a.progress,
  name: (a, b) => a.name.localeCompare(b.name),
  recent: (a, b) => b.created_at.localeCompare(a.created_at),
};

export function ProjectsView() {
  const { ws, notify } = useWorkspace();
  const { open } = usePanels();
  const [status, setStatus] = useState<ProjectStatus | "all">("all");
  const [order, setOrder] = useState<Order>("due");
  const [query, setQuery] = useState("");
  useOpenFromUrl(ws.projects, (id) => ({ type: "project", id }));

  const needle = query.trim().toLowerCase();
  const list = ws.projects
    .filter((p) => (status === "all" || p.status === status) && (!needle || `${p.name} ${p.key} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(needle)))
    .sort(ORDER[order]);
  const active = ws.projects.filter((p) => p.status === "active").length;
  const openTasks = ws.tasks.filter((t) => t.status !== "done" && t.project_id).length;

  const exportCsv = () => {
    const rows = ws.projects.map((p) => {
      const s = projectStats(p, ws);
      return [p.key, p.name, PROJECT_STATUS[p.status], STAGES[p.stage], p.progress, p.due, s.open, s.done, (s.focus / 60).toFixed(1), p.tags.join(" ")];
    });
    download(
      `shipdeck-projects-${today()}.csv`,
      toCsv([["Key", "Name", "Status", "Stage", "Progress", "Target", "Open tasks", "Done tasks", "Focus hours", "Tags"], ...rows]),
      "text/csv",
    );
    notify(`Exported ${counted(ws.projects.length, "project")}`);
  };

  return (
    <>
      <PageHeader title="Projects" sub={`${active} active, with ${openTasks} open tasks between them.`}>
        <Button icon="download" onClick={exportCsv}>
          Export
        </Button>
        <Button variant="primary" icon="plus" onClick={() => open({ type: "project" })}>
          New project
        </Button>
      </PageHeader>
      <Toolbar
        end={
          <select className={pillSelectClass} value={order} onChange={(e) => setOrder(e.target.value as Order)} aria-label="Sort projects">
            <option value="due">Target date</option>
            <option value="progress">Most progress</option>
            <option value="name">Name</option>
            <option value="recent">Newest</option>
          </select>
        }
      >
        <SearchField value={query} onChange={setQuery} label="Search projects" placeholder="Search projects, keys, tags" />
        <Chip pressed={status === "all"} onClick={() => setStatus("all")} count={ws.projects.length}>
          All
        </Chip>
        {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((s) => (
          <Chip key={s} pressed={status === s} onClick={() => setStatus(s)} count={ws.projects.filter((p) => p.status === s).length}>
            {PROJECT_STATUS[s]}
          </Chip>
        ))}
      </Toolbar>
      {list.length === 0 ? (
        <Empty icon="projects" title={ws.projects.length ? "No projects match" : "No projects yet"}>
          <p>{ws.projects.length ? "Try another filter." : "A project groups tasks, planned time, notes and files."}</p>
          <Button variant="primary" icon="plus" onClick={() => open({ type: "project" })}>
            New project
          </Button>
        </Empty>
      ) : (
        <div className={styles.grid}>
          {list.map((p, i) => (
            <ProjectCard key={p.id} project={p} dark={i === 0 && order === "due" && status !== "shipped"} />
          ))}
        </div>
      )}
    </>
  );
}

function ProjectCard({ project: p, dark }: { project: Project; dark: boolean }) {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const stats = projectStats(p, ws);
  const late = p.due && p.due < today() && p.status !== "shipped";
  return (
    <Card dark={dark} className={styles.card} data-paused={p.status === "paused" || undefined}>
      <div className={styles.top}>
        <code>{p.key}</code>
        <Tag tone={p.status === "shipped" ? "solid" : p.status === "paused" ? "muted" : undefined}>{PROJECT_STATUS[p.status]}</Tag>
      </div>
      <div>
        <h3>
          <button type="button" className={styles.open} onClick={() => open({ type: "project", id: p.id })}>
            {p.name}
          </button>
        </h3>
        <p className={styles.desc}>{p.description || "No description yet."}</p>
      </div>
      <div className={styles.stage}>
        <Ring value={p.progress} label={`${p.progress}% done`} />
        <div>
          <small>
            Stage {p.stage + 1} of {STAGES.length}
          </small>
          <b>{STAGES[p.stage]}</b>
          <StageDots stage={p.stage} />
        </div>
      </div>
      <div className={styles.meter}>
        <div>
          <span>Tasks done</span>
          <b>
            {stats.done}/{stats.total}
          </b>
        </div>
        <Meter value={stats.done} max={Math.max(1, stats.total)} />
        <small>
          {stats.open} open, {formatHours(stats.focus)} of focus logged
        </small>
      </div>
      <div className={styles.foot}>
        <span>{p.tags.slice(0, 3).join(", ")}</span>
        <span className={styles.links}>
          {p.repo_url && (
            <a href={p.repo_url} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} repository`}>
              <Icon name="repo" size={15} />
            </a>
          )}
          {p.live_url && (
            <a href={p.live_url} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} live site`}>
              <Icon name="external" size={15} />
            </a>
          )}
          <span className={cx(styles.due, late && styles.late)}>
            <Icon name="flag" size={13} /> {p.due ? dueLabel(p.due) : "No target"}
          </span>
        </span>
      </div>
    </Card>
  );
}
