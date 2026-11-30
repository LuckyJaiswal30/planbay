"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, Empty, PageHeader } from "@/components/ui/card";
import { SearchField } from "@/components/ui/form";
import { Toolbar } from "@/components/ui/layout";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { byId, hostOf } from "@/lib/workspace/queries";
import { LibraryTabs } from "./library-tabs";
import styles from "./library.module.css";

export function LinksView() {
  const { ws, notify } = useWorkspace();
  const { open } = usePanels();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const tags = [...new Set(ws.links.flatMap((l) => l.tags))].sort();
  const needle = query.trim().toLowerCase();
  const list = ws.links.filter((l) => (!tag || l.tags.includes(tag)) && (!needle || `${l.title} ${l.url} ${l.description}`.toLowerCase().includes(needle)));

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      notify("Link copied");
    } catch {
      notify("Couldn't copy. Select the address and copy it instead.", { tone: "error" });
    }
  };

  return (
    <>
      <PageHeader title="Library" sub="Docs, references and anything worth keeping.">
        <Button variant="primary" icon="plus" onClick={() => open({ type: "link" })}>
          Save a link
        </Button>
      </PageHeader>
      <LibraryTabs />
      <Toolbar>
        <SearchField value={query} onChange={setQuery} label="Search links" placeholder="Search links" />
        <Chip pressed={!tag} onClick={() => setTag("")}>
          All
        </Chip>
        {tags.map((t) => (
          <Chip key={t} pressed={tag === t} onClick={() => setTag(tag === t ? "" : t)}>
            {t}
          </Chip>
        ))}
      </Toolbar>
      {list.length === 0 ? (
        <Empty icon="link" title={ws.links.length ? "No links match" : "No links yet"}>
          <Button icon="plus" onClick={() => open({ type: "link" })}>
            Save a link
          </Button>
        </Empty>
      ) : (
        <div className={styles.links}>
          {list.map((l) => (
            <Card key={l.id} className={styles.link}>
              <div className={styles.linkTop}>
                <span className={styles.mark} aria-hidden="true">
                  {hostOf(l.url).slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <a href={l.url} target="_blank" rel="noopener noreferrer">
                    {l.title}
                  </a>
                  <small>{hostOf(l.url)}</small>
                </div>
              </div>
              {l.description && <p className={styles.desc}>{l.description}</p>}
              <div className={styles.linkFoot}>
                <span>{[byId(ws.projects, l.project_id)?.name, ...l.tags.slice(0, 3)].filter(Boolean).join(", ")}</span>
                <span>
                  <Button size="sm" variant="ghost" icon="copy" aria-label={`Copy ${l.title}`} onClick={() => copy(l.url)} />
                  <Button size="sm" variant="ghost" icon="edit" aria-label={`Edit ${l.title}`} onClick={() => open({ type: "link", id: l.id })} />
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
