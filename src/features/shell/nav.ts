import type { IconName } from "@/components/ui/icon";

export type NavItem = { href: string; label: string; icon: IconName; key: string };

/** Pages in the side rail. `key` is the letter used with G to jump there. */
export const NAV: NavItem[] = [
  { href: "/", label: "Overview", icon: "overview", key: "o" },
  { href: "/planner", label: "Planner", icon: "planner", key: "p" },
  { href: "/calendar", label: "Calendar", icon: "calendar", key: "c" },
  { href: "/tasks", label: "Tasks", icon: "tasks", key: "t" },
  { href: "/projects", label: "Projects", icon: "projects", key: "j" },
  { href: "/library", label: "Library", icon: "library", key: "l" },
  { href: "/people", label: "People", icon: "people", key: "e" },
  { href: "/reports", label: "Reports", icon: "reports", key: "r" },
];

export const MORE: NavItem[] = [
  { href: "/settings", label: "Settings", icon: "settings", key: "s" },
  { href: "/help", label: "Help", icon: "help", key: "h" },
];

export const MOBILE_TABS = ["/", "/planner", "/tasks", "/projects"];

export const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

export const titleFor = (path: string) => [...NAV, ...MORE].find((n) => isActive(path, n.href))?.label ?? "Shipdeck";
