/** A member who signed in with a password but still owes the two-step code is "unverified". */
export type Visitor = "guest" | "unverified" | "member";

export type Decision = { type: "next" } | { type: "rewrite"; to: string } | { type: "redirect"; to: string };

export const LANDING = "/welcome";
export const VERIFY = "/verify";
const OPEN = [LANDING, "/privacy", "/terms", "/auth"];
const GUEST_ONLY = ["/login", "/signup", "/forgot-password"];

const under = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

/** Only same-site paths are allowed as a place to return to after signing in. */
export function safeNext(value: string | null | undefined) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/";
}

const withNext = (target: string, next: string) => (next === "/" ? target : `${target}?next=${encodeURIComponent(next)}`);

/**
 * Decides what a request may see. Guests get the landing page at / and are sent to sign in elsewhere,
 * unverified members can only reach the two-step check, and members skip the guest pages.
 */
export function decide(path: string, visitor: Visitor, next: string | null = null): Decision {
  if (visitor === "guest") {
    if (path === "/") return { type: "rewrite", to: LANDING };
    if (under(path, OPEN) || under(path, GUEST_ONLY)) return { type: "next" };
    return { type: "redirect", to: withNext("/login", path === VERIFY ? "/" : path) };
  }
  if (visitor === "unverified") {
    if (
      path === VERIFY ||
      under(
        path,
        OPEN.filter((p) => p !== LANDING),
      )
    )
      return { type: "next" };
    return { type: "redirect", to: withNext(VERIFY, under(path, GUEST_ONLY) || path === LANDING ? "/" : path) };
  }
  if (path === VERIFY) return { type: "redirect", to: safeNext(next) };
  if (path === LANDING || under(path, GUEST_ONLY)) return { type: "redirect", to: "/" };
  return { type: "next" };
}
