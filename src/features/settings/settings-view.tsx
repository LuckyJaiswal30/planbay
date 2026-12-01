"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, ViewTransition } from "react";
import { PageHeader } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { AutomationTab } from "./automation-tab";
import { DataTab } from "./data-tab";
import { AppearanceTab, ProfileTab, WorkspaceTab } from "./profile-tabs";
import { SecurityTab } from "./security-tab";
import styles from "./settings.module.css";

const TABS = [
  { id: "profile", label: "Profile", icon: "user", Tab: ProfileTab },
  { id: "workspace", label: "Workspace", icon: "sliders", Tab: WorkspaceTab },
  { id: "automation", label: "Automation", icon: "spark", Tab: AutomationTab },
  { id: "appearance", label: "Appearance", icon: "sun", Tab: AppearanceTab },
  { id: "data", label: "Data", icon: "database", Tab: DataTab },
  { id: "security", label: "Security", icon: "lock", Tab: SecurityTab },
] satisfies { id: string; label: string; icon: IconName; Tab: () => React.ReactNode }[];

export function SettingsView() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const current = TABS.find((t) => t.id === params.get("tab")) ?? TABS[0];
  const nav = useRef<HTMLElement>(null);

  // On a phone the tab row scrolls sideways, so bring the open tab into view.
  useEffect(() => {
    nav.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current.id]);

  return (
    <>
      <PageHeader title="Settings" sub="Your profile, how the workspace runs, your data and your account's security." />
      <nav ref={nav} className={styles.tabs} aria-label="Settings">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={current.id === t.id ? "page" : undefined}
            onClick={() => router.replace(t.id === "profile" ? path : `${path}?tab=${t.id}`, { scroll: false })}
          >
            <Icon name={t.icon} size={15} />
            {t.label}
          </button>
        ))}
      </nav>
      <ViewTransition key={current.id} default="none" enter="page" exit="page">
        <div className={styles.body}>
          <current.Tab />
        </div>
      </ViewTransition>
    </>
  );
}
