"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Kbd } from "@/components/ui/badges";
import { Sheet } from "@/components/ui/sheet";
import { usePanels } from "@/features/panels/panels";
import { CREATE, useCreate } from "@/features/shell/create";
import { MORE, NAV } from "@/features/shell/nav";
import styles from "./search.module.css";

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (/^(input|textarea|select)$/i.test(target.tagName) || target.isContentEditable);

/** Global keys: ⌘K or / to search, ? for this list, G then a letter to jump, and a letter to create something. */
export function useShortcuts() {
  const { panel, open } = usePanels();
  const router = useRouter();
  const create = useCreate();
  const goPressed = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        return open({ type: "search" });
      }
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || panel || document.querySelector("dialog[open]")) return;

      const key = e.key.toLowerCase();
      if (Date.now() - goPressed.current < 1200) {
        goPressed.current = 0;
        const page = [...NAV, ...MORE].find((n) => n.key === key);
        if (page) {
          e.preventDefault();
          router.push(page.href);
        }
        return;
      }
      if (e.key === "?" || e.key === "/") {
        e.preventDefault();
        return open({ type: e.key === "?" ? "shortcuts" : "search" });
      }
      if (key === "i") {
        e.preventDefault();
        return open({ type: "interrupt" });
      }
      if (key === "g") {
        e.preventDefault();
        goPressed.current = Date.now();
        return;
      }
      const action = CREATE.find((c) => c.key?.toLowerCase() === key);
      if (action) {
        e.preventDefault();
        create(action.kind);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
}

export function ShortcutsSheet({ onClose }: { onClose: () => void }) {
  const groups: { title: string; keys: [string, string[]][] }[] = [
    {
      title: "Anywhere",
      keys: [
        ["Search everything", ["⌘", "K"]],
        ["Search", ["/"]],
        ["Show this list", ["?"]],
        ["Close a panel or menu", ["Esc"]],
      ],
    },
    { title: "Create", keys: [...CREATE.filter((c) => c.key).map((c): [string, string[]] => [c.label, [c.key!]]), ["Log an interruption", ["I"]]] },
    { title: "Go to", keys: [...NAV, ...MORE].map((n) => [n.label, ["G", n.key.toUpperCase()]]) },
    {
      title: "Planner block",
      keys: [
        ["Move 15 minutes", ["←", "→"]],
        ["Move a day", ["↑", "↓"]],
        ["Change length", ["Shift", "← →"]],
        ["Open details", ["Enter"]],
        ["Add a block", ["Double-click"]],
      ],
    },
    {
      title: "Task board",
      keys: [
        ["Open a task", ["Enter"]],
        ["Move between columns", ["Alt", "← →"]],
      ],
    },
  ];
  return (
    <Sheet title="Keyboard shortcuts" onClose={onClose} wide>
      <div className={styles.keys}>
        {groups.map((g) => (
          <section key={g.title}>
            <h3>{g.title}</h3>
            <ul>
              {g.keys.map(([label, keys]) => (
                <li key={label}>
                  <span>{label}</span>
                  <span>
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
