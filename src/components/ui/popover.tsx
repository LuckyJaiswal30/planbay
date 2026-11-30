"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./icon";
import styles from "./popover.module.css";

type Props = {
  trigger: (props: { "aria-expanded": boolean; "aria-haspopup": "true"; onClick: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "start" | "end";
  label: string;
};

/** A small floating panel under its trigger. It closes on Escape, on a click outside, or when an item calls `close`. */
export function Popover({ trigger, children, align = "end", label }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      ref.current?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={styles.root}>
      {trigger({ "aria-expanded": open, "aria-haspopup": "true", onClick: () => setOpen((o) => !o) })}
      {open && (
        <div className={cx(styles.panel, align === "start" && styles.start)} role="dialog" aria-label={label}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

type ItemProps = { icon?: IconName; onClick: () => void; href?: string; danger?: boolean; children: ReactNode; hint?: ReactNode };

/** A row in a popover menu. With `href` it navigates; `onClick` still runs, usually to close the menu. */
export function MenuItem({ icon, onClick, href, danger, children, hint }: ItemProps) {
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {children}
      {hint && <span className={styles.hint}>{hint}</span>}
    </>
  );
  const className = cx(styles.item, danger && styles.danger);
  return href ? (
    <Link href={href} className={className} onClick={onClick}>
      {content}
    </Link>
  ) : (
    <button type="button" className={className} onClick={onClick}>
      {content}
    </button>
  );
}

export const MenuDivider = () => <div className={styles.divider} role="separator" />;
