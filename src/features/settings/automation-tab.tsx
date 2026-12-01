"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/form";
import { useWorkspace } from "@/features/workspace/store";
import type { Profile } from "@/lib/workspace/types";
import styles from "./settings.module.css";

const ROLLOVER_SAID: Record<Profile["rollover"], string> = {
  ask: "Shipdeck will ask before moving blocks",
  auto: "Unfinished blocks will move on their own",
  off: "Unfinished blocks stay where they are",
};

export function AutomationTab() {
  const { ws, update } = useWorkspace();
  return (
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
  );
}
