"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormMessage } from "@/components/ui/form";
import { Tiles } from "@/components/ui/layout";
import { Sheet } from "@/components/ui/sheet";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { formatTime, today } from "@/lib/dates";
import { download, toCsv } from "@/lib/download";
import { BLOCK_KIND } from "@/lib/workspace/types";
import { deleteAccount, eraseWorkspace, signInAgain } from "@/server/actions/account";
import { fetchWorkspace } from "@/server/actions/workspace";
import { BackupsCard } from "./backups-card";
import styles from "./settings.module.css";

export function DataTab() {
  const { ws, range, replace, notify } = useWorkspace();
  const { open } = usePanels();
  const [pending, start] = useTransition();
  const [deleting, setDeleting] = useState(false);

  const counts: [string, number][] = [
    ["Projects", ws.projects.length],
    ["Tasks", ws.tasks.length],
    ["Planner blocks", ws.blocks.length],
    ["Events", ws.events.length],
    ["Notes", ws.notes.length],
    ["Links", ws.links.length],
    ["People", ws.people.length],
    ["Files", ws.files.length],
  ];

  const exportPlanner = () => {
    const rows = ws.blocks
      .toSorted((a, b) => a.date.localeCompare(b.date) || a.start_min - b.start_min)
      .map((b) => [b.date, formatTime(b.start_min), formatTime(b.start_min + b.dur_min), BLOCK_KIND[b.kind], b.status, b.title]);
    download(`shipdeck-planner-${today()}.csv`, toCsv([["Date", "Start", "End", "Kind", "Status", "Title"], ...rows]), "text/csv");
  };

  const erase = () =>
    open({
      type: "confirm",
      title: "Delete all your data?",
      body: "Every project, task, block, event, note, link, person and file is removed for good. Your account stays. This can't be undone, so export first if you might want it back.",
      confirm: "Delete everything",
      danger: true,
      run: () =>
        start(async () => {
          const result = await eraseWorkspace();
          if (!result.ok) return notify(`Couldn't delete: ${result.error}`, { tone: "error" });
          replace(await fetchWorkspace(range));
          notify("All data deleted");
        }),
    });

  return (
    <>
      <Card>
        <CardHeader title="What's stored" sub="In the database, readable only by your account" />
        <Tiles items={counts} />
      </Card>
      <BackupsCard />
      <Card>
        <CardHeader title="Export" sub="Take everything with you" />
        <div className={styles.row}>
          <span>
            Everything as JSON
            <small>Projects, tasks, blocks, events, notes, links, people and file names.</small>
          </span>
          <Button icon="download" onClick={() => download(`shipdeck-${today()}.json`, JSON.stringify(ws, null, 2), "application/json")}>
            Export JSON
          </Button>
        </div>
        <div className={styles.row}>
          <span>
            Planner as CSV
            <small>Every block with its date, time, kind and status.</small>
          </span>
          <Button icon="download" onClick={exportPlanner}>
            Export CSV
          </Button>
        </div>
        <div className={styles.row}>
          <span>
            Reload from the server
            <small>Pull the latest data if you changed something on another device.</small>
          </span>
          <Button
            icon="refresh"
            disabled={pending}
            onClick={() =>
              start(async () => {
                replace(await fetchWorkspace(range));
                notify("Up to date");
              })
            }
          >
            Reload
          </Button>
        </div>
      </Card>
      <Card>
        <CardHeader title="Start over or leave" />
        <div className={styles.row}>
          <span>
            Delete all my data
            <small>Removes everything in your workspace. Your account stays.</small>
          </span>
          <Button variant="danger" icon="trash" disabled={pending} onClick={erase}>
            Delete data
          </Button>
        </div>
        <div className={styles.row}>
          <span>
            Delete my account
            <small>Removes your workspace, files, backups and the account itself. You won&apos;t be able to sign in again.</small>
          </span>
          <Button variant="danger-primary" icon="trash" onClick={() => setDeleting(true)}>
            Delete account
          </Button>
        </div>
      </Card>
      {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
    </>
  );
}

function DeleteAccount({ onClose }: { onClose: () => void }) {
  const { account } = useWorkspace();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<{ text: string; reauth?: boolean } | null>(null);
  const [pending, start] = useTransition();
  const matches = typed.trim().toLowerCase() === account.email.toLowerCase();

  return (
    <Sheet
      title="Delete your account?"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {error?.reauth ? (
            <Button variant="primary" disabled={pending} onClick={() => start(() => signInAgain())}>
              Sign in again
            </Button>
          ) : (
            <Button
              variant="danger-primary"
              disabled={!matches || pending}
              onClick={() =>
                start(async () => {
                  const result = await deleteAccount(typed);
                  if (!result.ok) setError({ text: result.error, reauth: result.reauth });
                })
              }
            >
              {pending ? "Deleting…" : "Delete my account"}
            </Button>
          )}
        </>
      }
    >
      <p>This removes your workspace, every file and backup, and the account itself. It can&apos;t be undone. Export your data first if you might want it.</p>
      <Field label={`Type ${account.email} to confirm`}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} data-autofocus />
      </Field>
      {error && <FormMessage tone="error">{error.text}</FormMessage>}
    </Sheet>
  );
}
