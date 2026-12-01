"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspace } from "@/features/workspace/store";
import styles from "./library.module.css";

export function LibraryTabs() {
  const path = usePathname();
  const { ws } = useWorkspace();
  const tabs = [
    { href: "/library", label: "Notes", count: ws.notes.length },
    { href: "/library/links", label: "Links", count: ws.links.length },
    { href: "/library/files", label: "Files", count: ws.files.length },
  ];
  return (
    <nav className={styles.tabs} aria-label="Library">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}>
          {t.label}
          <em>{t.count}</em>
        </Link>
      ))}
    </nav>
  );
}
