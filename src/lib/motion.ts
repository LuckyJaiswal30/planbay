export type Point = { x: number; y: number };

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const canMorph = () => typeof document.startViewTransition === "function" && !document.hidden && !prefersReducedMotion();

/** Runs a DOM change inside a View Transition, or straight away when the browser can't or the visitor prefers less motion. */
export function morph(change: () => void) {
  if (!canMorph()) {
    change();
    return null;
  }
  return document.startViewTransition(change);
}

export function centerOf(el: Element): Point {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
