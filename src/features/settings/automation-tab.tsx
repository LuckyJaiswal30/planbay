"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { Segmented, Switch } from "@/components/ui/form";
import { useWorkspace } from "@/features/workspace/store";
import type { Profile } from "@/lib/workspace/types";
import { GithubCard } from "./github-card";
import styles from "./settings.module.css";

const ROLLOVER_SAID: Record<Profile["rollover"], string> = {
  ask: "Shipdeck will ask before moving blocks",
  auto: "Unfinished blocks will move on their own",
  off: "Unfinished blocks stay where they are",
};

export function AutomationTab() {
  const { ws, update } = useWorkspace();
  return (
    <>
      <Card>
        <CardHeader title="Unfinished blocks" sub="Focus, learning and admin blocks from the last week that were never marked done" />
        <div className={styles.row}>
          <span>
            When a day ends with work left
            <small>Moves them into the first free time from now, up to a week ahead. Weekends are skipped and meetings never move.</small>
          </span>
          <Segmented
            label="When a day ends with work left"
            value={ws.profile.rollover}
            onChange={(rollover) =>
              update(
                (d) => {
                  d.profile.rollover = rollover;
                  return ROLLOVER_SAID[rollover];
                },
                { undo: true },
              )
            }
            options={[
              { value: "ask", label: "Ask me" },
              { value: "auto", label: "Move them" },
              { value: "off", label: "Leave them" },
            ]}
          />
        </div>
      </Card>
      <Card>
        <CardHeader title="Weekly review" sub="A note written from your week: focus, what shipped, where the time went and what's next" />
        <Switch
          checked={ws.profile.review_reminder}
          onChange={(on) =>
            update(
              (d) => {
                d.profile.review_reminder = on;
                return on ? "Weekly review reminder on" : "Weekly review reminder off";
              },
              { undo: true },
            )
          }
          label="Remind me on Friday afternoon"
          hint="Shows in notifications from Friday at 14:00 until you write it. Reports → Write weekly review works any time."
        />
      </Card>
      <GithubCard />
    </>
  );
}
