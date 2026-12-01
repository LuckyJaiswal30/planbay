"use client";

import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { Kbd } from "@/components/ui/badges";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { MenuDivider, MenuItem, Popover } from "@/components/ui/popover";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { centerOf } from "@/lib/motion";
import { initials } from "@/lib/names";
import type { ThemeChoice } from "@/lib/theme";
import { signOut } from "@/server/actions/auth";
import { CREATE, useCreate } from "./create";
import { MORE, titleFor } from "./nav";
import { Notifications } from "./notifications";
import styles from "./shell.module.css";
import { switchTheme, useTheme } from "./theme";

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const path = usePathname();
  const { open } = usePanels();
  return (
    <header className={styles.top}>
      <div className={styles.mobileHead}>
        <button type="button" className={styles.iconButton} onClick={onMenu} aria-label="Open menu">
          <Icon name="menu" />
        </button>
        <BrandMark />
        <span>{titleFor(path)}</span>
      </div>
      <div className={`${styles.bar} glass`}>
        <button type="button" className={`${styles.search} ${styles.desktopOnly}`} onClick={() => open({ type: "search" })}>
          <Icon name="search" size={17} />
          Search
          <span className={styles.keys} aria-hidden="true">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        <ThemeToggle />
        <Notifications />
        <AccountMenu />
        <NewMenu />
      </div>
    </header>
  );
}

function ThemeToggle() {
  const { resolved } = useTheme();
  const next = resolved === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className={`${styles.iconButton} ${styles.desktopOnly}`}
      aria-label={`Switch to ${next} mode`}
      onClick={(e) => switchTheme(next, centerOf(e.currentTarget))}
    >
      <Icon name={resolved === "dark" ? "sun" : "moon"} />
    </button>
  );
}

const THEMES: { value: ThemeChoice; label: string; icon: IconName }[] = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "Match system", icon: "monitor" },
];

function NewMenu() {
  const create = useCreate();
  return (
    <Popover
      label="Create"
      trigger={(props) => (
        <Button variant="primary" icon="plus" aria-label="Create new" {...props}>
          <span className={styles.desktopOnly}>New</span>
        </Button>
      )}
    >
      {(close) =>
        CREATE.map((c) => (
          <MenuItem
            key={c.kind}
            icon={c.icon}
            hint={c.key && <Kbd>{c.key}</Kbd>}
            onClick={() => {
              close();
              create(c.kind);
            }}
          >
            {c.label}
          </MenuItem>
        ))
      }
    </Popover>
  );
}

function AccountMenu() {
  const { ws, account } = useWorkspace();
  const { open } = usePanels();
  const { choice } = useTheme();
  const [leaving, startLeaving] = useTransition();
  return (
    <Popover
      label="Account"
      trigger={(props) => (
        <button type="button" className={styles.iconButton} aria-label={`${ws.profile.full_name || account.email}, account`} {...props}>
          <span className={styles.avatar}>{initials(ws.profile.full_name, account.email)}</span>
        </button>
      )}
    >
      {(close) => (
        <>
          <div className={styles.user}>
            <b>{ws.profile.full_name || "Your account"}</b>
            <small>{account.email}</small>
          </div>
          <p className={styles.menuLabel}>Theme</p>
          {THEMES.map((t) => (
            <MenuItem key={t.value} icon={t.icon} onClick={() => switchTheme(t.value)} hint={choice === t.value ? <Icon name="check" size={15} /> : undefined}>
              {t.label}
            </MenuItem>
          ))}
          {MORE.length > 0 && <MenuDivider />}
          {MORE.map((m) => (
            <MenuItem key={m.href} icon={m.icon} href={m.href} onClick={close}>
              {m.label}
            </MenuItem>
          ))}
          <MenuItem
            icon="keyboard"
            hint={<Kbd>?</Kbd>}
            onClick={() => {
              close();
              open({ type: "shortcuts" });
            }}
          >
            Keyboard shortcuts
          </MenuItem>
          <MenuDivider />
          <MenuItem icon="logout" danger onClick={() => startLeaving(() => signOut())}>
            {leaving ? "Signing out…" : "Sign out"}
          </MenuItem>
        </>
      )}
    </Popover>
  );
}
