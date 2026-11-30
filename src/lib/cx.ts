/** Joins class names, skipping empty ones. Safe to call from server and client code. */
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");
