"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { today } from "@/lib/dates";
import { createSample } from "@/lib/workspace/sample";
import styles from "./overview.module.css";

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "projects", title: "Add your projects", body: "Give each a short key like API. Task numbers use it: API-12." },
  { icon: "tasks", title: "Capture tasks", body: "Drag them across the board as they move from to do to done." },
  { icon: "planner", title: "Plan focus blocks", body: "Drag blocks on the planner. Later blocks shift when one runs long." },
  { icon: "reports", title: "Review the week", body: "See focus hours, shipped tasks and where your time went." },
];

/** The first thing a new account sees: load a sample to explore, or start empty with a first project. */
export function Onboarding() {
  const { ws, update } = useWorkspace();
  const { open } = usePanels();

  const loadSample = () =>
    update(
      (d) => {
        Object.assign(d, createSample(today(), d.profile.week_start));
        d.profile.onboarded = true;
        return "Sample workspace loaded. Edit or delete anything, it's all yours.";
      },
      { undo: true },
    );

  const startEmpty = () => {
    update((d) => {
      d.profile.onboarded = true;
    });
    open({ type: "project" });
  };

  return (
    <div className={styles.onboard}>
      <Card dark className={styles.hero}>
        <p>Welcome to {ws.profile.workspace_name}</p>
        <h2>Plan your week, protect your focus, and see what you ship.</h2>
        <p>Projects hold tasks. Tasks get planned into time blocks. Finished blocks and shipped tasks fill your reports.</p>
        <div className={styles.actions}>
          <Button variant="primary" icon="spark" onClick={loadSample}>
            Load a sample workspace
          </Button>
          <Button onClick={startEmpty}>Start empty with a project</Button>
        </div>
      </Card>
      <ol className={styles.steps}>
        {STEPS.map((s) => (
          <li key={s.title}>
            <Card className={styles.step}>
              <Icon name={s.icon} />
              <b>{s.title}</b>
              <p>{s.body}</p>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
