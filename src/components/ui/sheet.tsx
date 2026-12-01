"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Button } from "./button";
import styles from "./sheet.module.css";

type Props = {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  side?: boolean;
  wide?: boolean;
  label?: string;
};

/**
 * A modal dialog, or a drawer from the right with `side`. It opens when mounted, closes on Escape or a
 * click outside, and returns focus to whatever opened it. Put `data-autofocus` on the first field.
 */
export function Sheet({ title, onClose, children, footer, side, wide, label }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  // Fields here save on blur, so blur the focused one first: Escape would otherwise close the sheet with its edit unsaved.
  const close = () => {
    (document.activeElement as HTMLElement | null)?.blur();
    onClose();
  };

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={cx(styles.sheet, side ? styles.drawer : styles.modal, wide && styles.wide)}
      aria-label={label ?? (typeof title === "string" ? title : undefined)}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className={styles.panel}>
        <header className={styles.head}>
          <div className={styles.title}>{title}</div>
          <Button icon="x" variant="ghost" aria-label="Close" onClick={close} />
        </header>
        <div className={styles.content}>{children}</div>
        {footer && <footer className={styles.foot}>{footer}</footer>}
      </div>
    </dialog>
  );
}
