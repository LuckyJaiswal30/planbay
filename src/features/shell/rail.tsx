"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/ui/brand-mark";
import { Icon } from "@/components/ui/icon";
import { useWorkspace } from "@/features/workspace/store";
import { isActive, MORE, NAV, type NavItem } from "./nav";
import styles from "./shell.module.css";

const SAVE_LABEL = { saved: "All changes saved", saving: "Saving…", error: "Not saved" };

export function Rail() {
  const path = usePathname();
  const { ws, saveState } = useWorkspace();
  const inFlight = ws.tasks.filter((t) => t.status === "doing" || t.status === "review").length;

  const item = (n: NavItem) => (
    <li key={n.href}>
      <Link href={n.href} aria-current={isActive(path, n.href) ? "page" : undefined}>
        <Icon name={n.icon} size={19} />
        <span>{n.label}</span>
        {n.href === "/tasks" && inFlight > 0 && (
          <em className={styles.count} aria-label={`${inFlight} in progress or review`}>
            {inFlight}
          </em>
        )}
      </Link>
    </li>
  );

  return (
    <aside className={`${styles.rail} glass`} aria-label="Workspace">
      <Link href="/" className={styles.brand} aria-label={`${ws.profile.workspace_name} overview`}>
        <BrandMark />
      </Link>
      <nav aria-label="Main">
        <ul>{NAV.map(item)}</ul>
      </nav>
      {MORE.length > 0 && <ul className={styles.railFoot}>{MORE.map(item)}</ul>}
      <span className={styles.saveDot} data-state={saveState} role="status" title={SAVE_LABEL[saveState]}>
        <span className="sr-only">{SAVE_LABEL[saveState]}</span>
      </span>
    </aside>
  );
}
