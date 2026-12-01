"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";
import { Timeline } from "@/features/planner/timeline";
import { Heatmap } from "@/features/reports/heatmap";
import { useWorkspace } from "@/features/workspace/store";
import { formatDate, greeting, isWeekend, minutesNow, today, weekDays } from "@/lib/dates";
import { firstName, isLongName } from "@/lib/names";
import { blocksOn } from "@/lib/workspace/schedule";
import { streak } from "@/lib/workspace/stats";
import { ComingUp, PinnedNote, ProjectProgress, UpNext, WeekNumbers } from "./cards";
import { NowCard } from "./now-card";
import { Onboarding } from "./onboarding";
import { RolloverPrompt } from "./rollover";
import styles from "./overview.module.css";

export function OverviewView() {
  const { ws } = useWorkspace();
  const { open } = usePanels();
  const [hour] = useState(() => new Date().getHours());
  const date = today();
  const name = firstName(ws.profile.full_name);
  const fresh = !ws.profile.onboarded && ws.projects.length + ws.tasks.length + ws.blocks.length === 0;
  const left = blocksOn(ws.blocks, date).filter((b) => b.status === "planned" && b.kind !== "break" && b.start_min + b.dur_min > minutesNow()).length;
  const dueToday = ws.tasks.filter((t) => t.status !== "done" && t.due === date).length;
  const inReview = ws.tasks.filter((t) => t.status === "review").length;
  const days = streak(ws);
  const week = weekDays(date, ws.profile.week_start);

  return (
    <>
      <header className={styles.head}>
        <div>
          <h1 className={styles.greet} data-long={isLongName(name) || undefined}>
            {greeting(hour)}
            {name && `, ${name}`}
          </h1>
          <p className={styles.date}>{formatDate(date, { weekday: "long", day: "numeric", month: "long" })}</p>
          <ul className={styles.facts} aria-label="Today">
            <li>
              <b>{left}</b> {left === 1 ? "block" : "blocks"} left
            </li>
            <li>
              <b>{dueToday}</b> due today
            </li>
            {inReview > 0 && (
              <li>
                <b>{inReview}</b> waiting for review
              </li>
            )}
          </ul>
        </div>
        <div className={styles.tools}>
          <span className={styles.streak} title="Days in a row with finished focus time or a shipped task">
            <span>
              <Icon name="fire" size={16} />
            </span>
            <span>
              <b>{days}</b>
              <small>day streak</small>
            </span>
          </span>
          <Button variant="primary" icon="plus" onClick={() => open({ type: "block" })}>
            Plan a block
          </Button>
        </div>
      </header>

      {fresh ? (
        <Onboarding />
      ) : (
        <div className={styles.grid}>
          <RolloverPrompt className={styles.span12} />
          <NowCard className={styles.span5} />
          <WeekNumbers className={styles.span7} />
          <Card className={styles.span12} aria-labelledby="week-title">
            <CardHeader id="week-title" title="This week" sub="Drag a block to move it.">
              <Link className={buttonClass({ iconOnly: true })} href="/planner" aria-label="Open the planner">
                <Icon name="go" />
              </Link>
            </CardHeader>
            <Timeline dates={isWeekend(date) ? week : week.filter((d) => !isWeekend(d))} />
          </Card>
          <ProjectProgress className={styles.span4} />
          <UpNext className={styles.span5} />
          <PinnedNote className={styles.span3} />
          <Card className={styles.span7} aria-labelledby="activity-title">
            <CardHeader id="activity-title" title="Activity" sub="Focus hours and shipped tasks, last 18 weeks" />
            <Heatmap />
          </Card>
          <ComingUp className={styles.span5} />
        </div>
      )}
    </>
  );
}
