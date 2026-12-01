"use client";

import { use, useEffect, useState, ViewTransition, type ReactNode } from "react";
import { browser } from "react-dom";
import { AutoRollover } from "@/features/overview/rollover";
import { PanelHost } from "@/features/panels/panel-host";
import { PanelsProvider } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { MenuSheet, TabBar } from "./mobile";
import { Rail } from "./rail";
import styles from "./shell.module.css";
import { Toasts } from "./toasts";
import { useIdleSignOut } from "./use-idle-sign-out";
import { TopBar } from "./top-bar";

/** Dates and times depend on the visitor's own time zone, which only the browser knows, so the workspace renders there. */
export function BrowserOnly({ children }: { children: ReactNode }) {
  use(browser("Shipdeck shows dates and times in your own time zone, which only the browser knows."));
  return children;
}

export function Shell({ children }: { children: ReactNode }) {
  const { ws } = useWorkspace();
  const [menu, setMenu] = useState(false);
  useIdleSignOut(ws.profile.idle_lock_min);

  useEffect(() => {
    document.documentElement.dataset.density = ws.profile.density;
  }, [ws.profile.density]);

  return (
    <PanelsProvider>
      <div className={styles.root}>
        <a className={styles.skip} href="#main">
          Skip to content
        </a>
        <Rail />
        <TopBar onMenu={() => setMenu(true)} />
        <main id="main" className={styles.main} tabIndex={-1}>
          <ViewTransition default="none" enter="page" exit="page">
            {children}
          </ViewTransition>
        </main>
        <TabBar onMore={() => setMenu(true)} />
        {menu && <MenuSheet onClose={() => setMenu(false)} />}
        <PanelHost />
        <AutoRollover />
        <Toasts />
      </div>
    </PanelsProvider>
  );
}

export function ShellSkeleton() {
  return (
    <div className={styles.root} aria-busy="true" aria-label="Loading your workspace">
      <div className={styles.skeleton}>
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
