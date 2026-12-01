"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Note } from "@/components/ui/layout";
import { useWorkspace } from "@/features/workspace/store";
import { formatDate } from "@/lib/dates";
import { download, formatBytes } from "@/lib/download";
import { createClient } from "@/lib/supabase/browser";
import styles from "./settings.module.css";

/** The daily backups the server keeps for this account, ready to download. */
export function BackupsCard() {
  const { account, notify } = useWorkspace();
  const [list, setList] = useState<{ name: string; size: number }[] | null>(null);

  useEffect(() => {
    createClient()
      .storage.from("backups")
      .list(account.id, { limit: 20, sortBy: { column: "name", order: "desc" } })
      .then(({ data }) => setList((data ?? []).map((f) => ({ name: f.name, size: Number(f.metadata?.size ?? 0) }))));
  }, [account.id]);

  const save = async (name: string) => {
    const { data, error } = await createClient().storage.from("backups").download(`${account.id}/${name}`);
    if (error) return notify("That backup couldn't be downloaded. Try again.", { tone: "error" });
    download(`shipdeck-backup-${name}`, data);
  };

  return (
    <Card>
      <CardHeader title="Daily backups" sub="A copy of all your data, saved every day to a private folder. The newest 7 are kept." />
      {list === null ? (
        <Note>Checking…</Note>
      ) : list.length === 0 ? (
        <Note>No backups yet. The first one is made by the next daily run.</Note>
      ) : (
        list.slice(0, 7).map((f) => (
          <div key={f.name} className={styles.row}>
            <span>
              {formatDate(f.name.replace(".json", ""), { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
              <small>{formatBytes(f.size)}</small>
            </span>
            <Button size="sm" icon="download" onClick={() => save(f.name)}>
              Download
            </Button>
          </div>
        ))
      )}
    </Card>
  );
}
