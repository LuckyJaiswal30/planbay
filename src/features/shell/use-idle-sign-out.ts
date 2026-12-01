"use client";

import { useEffect } from "react";
import { signOut } from "@/server/actions/auth";

const KEY = "shipdeck:last-active";
const ACTIVITY = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Signs this browser out after `minutes` without a click, key press or scroll. Activity is shared through
 * localStorage, so working in one tab keeps the others signed in. 0 turns it off.
 */
export function useIdleSignOut(minutes: number) {
  useEffect(() => {
    if (!minutes) return;
    let last = Date.now();
    const mark = () => {
      if (Date.now() - last < 10_000) return;
      last = Date.now();
      try {
        localStorage.setItem(KEY, String(last));
      } catch {}
    };
    const lastActive = () => {
      try {
        return Math.max(last, Number(localStorage.getItem(KEY)) || 0);
      } catch {
        return last;
      }
    };
    const check = () => {
      if (Date.now() - lastActive() < minutes * 60_000) return;
      clearInterval(timer);
      signOut("local", "idle");
    };
    ACTIVITY.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    document.addEventListener("visibilitychange", check);
    const timer = setInterval(check, 15_000);
    return () => {
      ACTIVITY.forEach((e) => window.removeEventListener(e, mark));
      document.removeEventListener("visibilitychange", check);
      clearInterval(timer);
    };
  }, [minutes]);
}
