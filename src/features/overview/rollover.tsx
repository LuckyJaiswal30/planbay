"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { useWorkspace } from "@/features/workspace/store";
import { minutesNow, today } from "@/lib/dates";
import { rollOver, staleBlocks } from "@/lib/workspace/rollover";
import styles from "./overview.module.css";

const AUTO_KEY = "shipdeck:rollover-ran";
const LATER_KEY = "shipdeck:rollover-later";

const readFlag = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const writeFlag = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};

function useRollover() {
  const { ws, update } = useWorkspace();
  const date = today();
  const stale = staleBlocks(ws, date);

  const move = () => {
    const { moved, left } = rollOver(ws.blocks, stale, { today: date, now: minutesNow(), start: ws.profile.day_start, end: ws.profile.day_end });
    if (!moved.length) return update(() => "No free time in the next week to move them into");
    const count = moved.length;
    update(
      (d) => {
        moved.forEach((m) =>
          Object.assign(
            d.blocks.find((b) => b.id === m.id)!,
            { date: m.date, start_min: m.start_min, after_id: null },
          ),
        );
        return `Moved ${count} unfinished ${count === 1 ? "block" : "blocks"} into free time${left.length ? `. ${left.length} didn't fit` : ""}`;
      },
      { undo: true, log: { kind: "planner", text: `Rolled ${count} unfinished ${count === 1 ? "block" : "blocks"} forward`, href: "/planner" } },
    );
  };

  const skip = () => {
    const ids = new Set(stale.map((b) => b.id));
    update(
      (d) => {
        d.blocks.forEach((b) => ids.has(b.id) && (b.status = "skipped"));
        return `Marked ${ids.size} ${ids.size === 1 ? "block" : "blocks"} as skipped`;
      },
      { undo: true },
    );
  };

  return { stale, move, skip, mode: ws.profile.rollover, date };
}

/** With "Move them" chosen, moves unfinished blocks once a day without asking. */
export function AutoRollover() {
  const { stale, move, mode, date } = useRollover();
  const due = mode === "auto" && stale.length > 0 && readFlag(AUTO_KEY) !== date;
  const run = useEffectEvent(() => {
    writeFlag(AUTO_KEY, date);
    move();
  });
  useEffect(() => {
    if (due) run();
  }, [due]);
  return null;
}

/** With "Ask me" chosen, offers to move unfinished blocks into free time or mark them skipped. */
export function RolloverPrompt({ className }: { className?: string }) {
  const { stale, move, skip, mode, date } = useRollover();
  const [later, setLater] = useState(() => readFlag(LATER_KEY) === date);
  if (mode !== "ask" || later || !stale.length) return null;
  const count = stale.length;
  const one = count === 1;
  return (
    <Card className={`${styles.rollover} ${className}`} aria-labelledby="rollover-title">
      <span aria-hidden="true">
        <Icon name="refresh" size={18} />
      </span>
      <div>
        <h2 id="rollover-title">
          {count} unfinished {one ? "block" : "blocks"} from earlier
        </h2>
        <p>
          {stale
            .slice(0, 3)
            .map((b) => b.title)
            .join(", ")}
          {count > 3 ? ` and ${count - 3} more` : ""}. Move {one ? "it" : "them"} into the first free time from now, or mark {one ? "it" : "them"} skipped.
        </p>
      </div>
      <div className={styles.actions}>
        <Button
          variant="ghost"
          onClick={() => {
            writeFlag(LATER_KEY, date);
            setLater(true);
          }}
        >
          Not now
        </Button>
        <Button onClick={skip}>Mark skipped</Button>
        <Button variant="primary" icon="planner" onClick={move}>
          Move to free time
        </Button>
      </div>
    </Card>
  );
}
