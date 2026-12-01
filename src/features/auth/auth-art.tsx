"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import styles from "./auth.module.css";

type Mood = "locked" | "typing" | "opening" | "denied" | "sent";

const WEEK = [
  {
    day: "Mon",
    blocks: [
      [0, 30, "Plan"],
      [34, 36, "Deep work"],
      [74, 18, "Sync"],
    ],
  },
  {
    day: "Tue",
    blocks: [
      [0, 44, "Refunds API"],
      [50, 22, "Review"],
      [76, 20, "Docs"],
    ],
  },
  {
    day: "Wed",
    blocks: [
      [6, 28, "Streak bug"],
      [40, 40, "Deep work"],
    ],
  },
  {
    day: "Thu",
    blocks: [
      [0, 22, "Standup"],
      [26, 46, "Idempotency"],
      [78, 18, "Email"],
    ],
  },
  {
    day: "Fri",
    blocks: [
      [10, 36, "Release"],
      [52, 30, "Weekly review"],
    ],
  },
] as const;

/**
 * A frosted preview of a workspace with the "where you left off" note on top. Typing thins the frost (it
 * counts key presses and never reads them), submitting clears it, an error frosts it over again and a
 * sent email settles it. It watches the form next to it through the DOM, so the forms stay unaware of it.
 */
export function AuthArt() {
  const [mood, setMood] = useState<Mood>("locked");
  const [keys, setKeys] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const main = ref.current?.closest("[data-auth]")?.querySelector("main");
    if (!main) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.target instanceof HTMLInputElement) || e.key.length !== 1) return;
      setKeys((k) => Math.min(k + 1, 24));
      setMood((m) => (m === "locked" || m === "denied" ? "typing" : m));
    };
    const read = () => {
      if (main.querySelector('[role="alert"]')) return setMood("denied");
      if (main.querySelector('[role="status"]')) return setMood("sent");
      if (main.querySelector('button[type="submit"]:disabled')) return setMood("opening");
    };
    const watcher = new MutationObserver(read);
    watcher.observe(main, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled"] });
    main.addEventListener("keydown", onKey);
    return () => {
      watcher.disconnect();
      main.removeEventListener("keydown", onKey);
    };
  }, []);

  const frost = mood === "opening" || mood === "sent" ? 0 : mood === "denied" ? 14 : Math.max(2, 14 - keys * 0.5);

  return (
    <div ref={ref} className={styles.art} data-mood={mood} aria-hidden="true" style={{ "--frost": `${frost}px` } as CSSProperties}>
      <div className={styles.week}>
        {WEEK.map((d) => (
          <div key={d.day} className={styles.weekRow}>
            <span>{d.day}</span>
            <div>
              {d.blocks.map(([left, width, title]) => (
                <i key={title} style={{ left: `${left}%`, width: `${width}%` }}>
                  {title}
                </i>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={styles.resume}>
        <span>
          <Icon name="pin" size={14} /> Where you left off
        </span>
        <b>Idempotency keys</b>
        <p>Next: reuse the stored response when the key repeats.</p>
      </div>
    </div>
  );
}
