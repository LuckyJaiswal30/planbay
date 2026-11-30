"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { useWorkspace } from "@/features/workspace/store";
import styles from "./shell.module.css";

/** One toast at a time. Errors stay longer, and so do toasts that can be undone. */
export function Toasts() {
  const { toast, dismiss } = useWorkspace();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(dismiss, toast.tone === "error" ? 9000 : toast.undo ? 6500 : 3500);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  return (
    <div className={styles.toasts} role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className={styles.toast} data-tone={toast.tone}>
          <Icon name={toast.tone === "error" ? "flag" : "check"} size={16} />
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                dismiss();
                toast.undo?.();
              }}
            >
              Undo
            </button>
          )}
          <button type="button" onClick={dismiss} aria-label="Dismiss">
            <Icon name="x" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
