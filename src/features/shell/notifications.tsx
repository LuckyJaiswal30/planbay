"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { Popover } from "@/components/ui/popover";
import { withCode } from "@/features/tasks/text";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo, today } from "@/lib/dates";
import { reminders, type Reminder } from "@/lib/workspace/reminders";
import styles from "./shell.module.css";

const KEY = "shipdeck:dismissed";
const EVENT = "shipdeck:dismissed";

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

/** Reminders dismissed today, kept in this browser. Older ones are dropped whenever the list is saved. */
function useDismissed() {
  const raw = useSyncExternalStore(
    (onChange) => {
      window.addEventListener(EVENT, onChange);
      return () => window.removeEventListener(EVENT, onChange);
    },
    read,
    () => "",
  );
  const dismiss = (ids: string[]) => {
    const kept = read()
      .split("|")
      .filter((id) => id.endsWith(today()));
    try {
      localStorage.setItem(KEY, [...new Set([...kept, ...ids])].join("|"));
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  return { dismissed: new Set(raw.split("|").filter(Boolean)), dismiss };
}

const ICONS: Record<Reminder["kind"], IconName> = { late: "flag", today: "clock", event: "calendar", person: "people", review: "doc", activity: "spark" };

export function Notifications() {
  const { ws, update } = useWorkspace();
  const router = useRouter();
  const { dismissed, dismiss } = useDismissed();
  const items = reminders(ws, dismissed);
  const unread = items.filter((i) => i.unread).length;

  const markRead = (list: Reminder[]) => {
    dismiss(list.filter((i) => i.kind !== "activity").map((i) => i.id));
    const activity = new Set(list.filter((i) => i.kind === "activity" && i.unread).map((i) => i.id.slice("activity:".length)));
    if (activity.size) update((d) => d.activity.forEach((a) => activity.has(a.id) && (a.read = true)));
  };

  return (
    <Popover
      label="Notifications"
      trigger={(props) => (
        <button type="button" className={styles.iconButton} aria-label={`Notifications, ${unread} unread`} {...props}>
          <Icon name="bell" />
          {unread > 0 && <em className={styles.count}>{unread > 9 ? "9+" : unread}</em>}
        </button>
      )}
    >
      {(close) => (
        <div className={styles.notices}>
          <header>
            <b>Notifications</b>
            <button type="button" disabled={!unread} onClick={() => markRead(items)}>
              Mark all read
            </button>
          </header>
          {items.length === 0 ? (
            <p>You&apos;re all caught up. Late tasks, today&apos;s events and follow-ups show up here.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    data-unread={item.unread || undefined}
                    onClick={() => {
                      markRead([item]);
                      close();
                      router.push(item.href);
                    }}
                  >
                    <span data-kind={item.kind}>
                      <Icon name={ICONS[item.kind]} size={15} />
                    </span>
                    <span>
                      {withCode(item.text)}
                      <small>{item.at ? timeAgo(item.at) : item.detail}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Popover>
  );
}
