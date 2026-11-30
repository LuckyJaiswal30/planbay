"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/badges";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, Empty, PageHeader } from "@/components/ui/card";
import { SearchField } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Note, Tiles, Toolbar } from "@/components/ui/layout";
import { useOpenFromUrl, usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { daysBetween, dueLabel, relativeDay, today } from "@/lib/dates";
import { initials } from "@/lib/names";
import { hostOf } from "@/lib/workspace/queries";
import styles from "./people.module.css";
import { useTalkedToday } from "./use-talked-today";

export function PeopleView() {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const talked = useTalkedToday();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const date = today();
  useOpenFromUrl(ws.people, (id) => ({ type: "person", id }));

  const isDue = (followUp: string | null) => !!followUp && followUp <= date;
  const due = ws.people.filter((p) => isDue(p.next_follow_up));
  const tags = [...new Set(ws.people.flatMap((p) => p.tags))].sort();
  const needle = query.trim().toLowerCase();
  const list = ws.people
    .filter((p) => filter === "all" || (filter === "due" ? isDue(p.next_follow_up) : p.tags.includes(filter)))
    .filter((p) => !needle || `${p.name} ${p.role} ${p.company} ${p.email} ${p.notes}`.toLowerCase().includes(needle))
    .sort((a, b) => (a.next_follow_up ?? "9999").localeCompare(b.next_follow_up ?? "9999") || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="People"
        sub={`${ws.people.length} ${ws.people.length === 1 ? "person" : "people"}, ${due.length ? `${due.length} to follow up with` : "nobody to follow up with yet"}.`}
      >
        <Button variant="primary" icon="plus" onClick={() => open({ type: "person" })}>
          Add a person
        </Button>
      </PageHeader>
      <Toolbar>
        <SearchField value={query} onChange={setQuery} label="Search people" placeholder="Search people" />
        <Chip pressed={filter === "all"} onClick={() => setFilter("all")} count={ws.people.length}>
          Everyone
        </Chip>
        <Chip pressed={filter === "due"} onClick={() => setFilter("due")} count={due.length}>
          Follow up
        </Chip>
        {tags.map((t) => (
          <Chip key={t} pressed={filter === t} onClick={() => setFilter(t)}>
            {t}
          </Chip>
        ))}
      </Toolbar>
      {list.length === 0 ? (
        <Empty icon="people" title={ws.people.length ? "Nobody matches" : "No people yet"}>
          <p>Keep clients, collaborators and mentors here, with a date to follow up.</p>
          <Button icon="plus" onClick={() => open({ type: "person" })}>
            Add a person
          </Button>
        </Empty>
      ) : (
        <div className={styles.grid}>
          {list.map((p) => {
            const quiet = p.last_contacted ? daysBetween(p.last_contacted, date) : null;
            return (
              <Card key={p.id} className={styles.card} data-due={isDue(p.next_follow_up) || undefined}>
                <button type="button" className={styles.top} onClick={() => open({ type: "person", id: p.id })}>
                  <span className={styles.avatar}>{initials(p.name.replace(/^Sample:\s*/, ""), "")}</span>
                  <span>
                    <b>{p.name}</b>
                    <small>{[p.role, p.company].filter(Boolean).join(" at ") || "No role yet"}</small>
                  </span>
                </button>
                <Tiles
                  items={[
                    ["Last talked", p.last_contacted ? relativeDay(p.last_contacted) : "Never"],
                    [
                      "Follow up",
                      <span key="f" className={isDue(p.next_follow_up) ? styles.late : undefined}>
                        {p.next_follow_up ? dueLabel(p.next_follow_up) : "Not set"}
                      </span>,
                    ],
                  ]}
                />
                {quiet !== null && quiet > 30 && <Note>It&apos;s been {quiet} days. Worth a quick hello?</Note>}
                <div className={styles.foot}>
                  <span>{p.tags.slice(0, 3).join(", ")}</span>
                  <span>
                    {p.email && (
                      <a className={buttonClass({ size: "sm", variant: "ghost", iconOnly: true })} href={`mailto:${p.email}`} aria-label={`Email ${p.name}`}>
                        <Icon name="mail" size={15} />
                      </a>
                    )}
                    {p.url && (
                      <a
                        className={buttonClass({ size: "sm", variant: "ghost", iconOnly: true })}
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${p.name}'s website, ${hostOf(p.url)}`}
                      >
                        <Icon name="external" size={15} />
                      </a>
                    )}
                    <Button size="sm" icon="check" onClick={() => talked(p.id)} disabled={p.last_contacted === date}>
                      {p.last_contacted === date ? "Logged today" : "Talked today"}
                    </Button>
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
