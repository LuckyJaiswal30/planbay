"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { useWorkspace } from "@/features/workspace/store";
import { isActive, MOBILE_TABS, MORE, NAV } from "./nav";
import styles from "./shell.module.css";

export function TabBar({ onMore }: { onMore: () => void }) {
  const path = usePathname();
  const tabs = NAV.filter((n) => MOBILE_TABS.includes(n.href));
  const elsewhere = !tabs.some((t) => isActive(path, t.href));
  return (
    <nav className={`${styles.tabbar} glass`} aria-label="Main">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={isActive(path, t.href) ? "page" : undefined}>
          <Icon name={t.icon} size={20} />
          {t.label}
        </Link>
      ))}
      <button type="button" onClick={onMore} data-on={elsewhere || undefined}>
        <Icon name="dots" size={20} />
        More
      </button>
    </nav>
  );
}

/** Every page in one list, for phones. It closes itself once you pick one. */
export function MenuSheet({ onClose }: { onClose: () => void }) {
  const path = usePathname();
  const { ws } = useWorkspace();
  const opened = useRef(path);

  useEffect(() => {
    if (path !== opened.current) onClose();
  }, [path, onClose]);

  return (
    <Sheet title={ws.profile.workspace_name} label="Menu" onClose={onClose}>
      <ul className={styles.sheetNav}>
        {[...NAV, ...MORE].map((n) => (
          <li key={n.href}>
            <Link href={n.href} aria-current={isActive(path, n.href) ? "page" : undefined}>
              <Icon name={n.icon} size={18} />
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
