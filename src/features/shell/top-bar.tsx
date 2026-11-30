"use client";

import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Icon, type IconName } from "@/components/ui/icon";
import { MenuDivider, MenuItem, Popover } from "@/components/ui/popover";
import { useWorkspace } from "@/features/workspace/store";
import { centerOf } from "@/lib/motion";
import { initials } from "@/lib/names";
import type { ThemeChoice } from "@/lib/theme";
import { signOut } from "@/server/actions/auth";
import { MORE, titleFor } from "./nav";
import styles from "./shell.module.css";
import { switchTheme, useTheme } from "./theme";

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const path = usePathname();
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
        <ThemeToggle />
        <AccountMenu />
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

function AccountMenu() {
  const { ws, account } = useWorkspace();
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
          <MenuDivider />
          <MenuItem icon="logout" danger onClick={() => startLeaving(() => signOut())}>
            {leaving ? "Signing out…" : "Sign out"}
          </MenuItem>
        </>
      )}
    </Popover>
  );
}
