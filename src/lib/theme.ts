export type ThemeChoice = "light" | "dark" | "system";

const KEY = "shipdeck:theme";
export const THEME_EVENT = "shipdeck:theme";

/** Runs before first paint so the page never flashes the wrong theme. `follow` ignores the saved choice. */
export const themeScript = (follow = false) =>
  `(()=>{let c="system";try{${follow ? "" : `c=localStorage.getItem("${KEY}")||c;`}}catch{}const d=c==="dark"||(c==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.dataset.themeChoice=c})()`;

export function readTheme(): ThemeChoice {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export const prefersDark = () => matchMedia("(prefers-color-scheme: dark)").matches;

export const resolveTheme = (choice: ThemeChoice) => (choice === "dark" || (choice === "system" && prefersDark()) ? "dark" : "light");

export function saveTheme(choice: ThemeChoice) {
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(choice);
  root.dataset.themeChoice = choice;
  try {
    if (choice === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {}
  window.dispatchEvent(new Event(THEME_EVENT));
}
