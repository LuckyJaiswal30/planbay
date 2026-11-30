"use client";

import { useSyncExternalStore } from "react";
import { morph, type Point } from "@/lib/motion";
import { readTheme, resolveTheme, saveTheme, THEME_EVENT, type ThemeChoice } from "@/lib/theme";

function subscribe(onChange: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (readTheme() === "system") saveTheme("system");
    onChange();
  };
  window.addEventListener(THEME_EVENT, onChange);
  media.addEventListener("change", onSystem);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    media.removeEventListener("change", onSystem);
  };
}

const current = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** Switches theme. Given the point that was clicked, the new theme spreads out from it in a circle. */
export function switchTheme(choice: ThemeChoice, from?: Point) {
  if (!from || current() === resolveTheme(choice)) return saveTheme(choice);
  const transition = morph(() => saveTheme(choice));
  const radius = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  transition?.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${radius}px at ${from.x}px ${from.y}px)`] },
        { duration: 600, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {});
}

export function useTheme() {
  const choice = useSyncExternalStore(subscribe, readTheme, () => "system" as ThemeChoice);
  const resolved = useSyncExternalStore(subscribe, current, () => "light" as const);
  return { choice, resolved };
}
