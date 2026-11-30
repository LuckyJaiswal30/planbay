import { STAGES } from "@/lib/workspace/types";
import styles from "./projects.module.css";

export function StageDots({ stage }: { stage: number }) {
  return (
    <span className={styles.dots} role="img" aria-label={`Stage ${stage + 1} of ${STAGES.length}: ${STAGES[stage]}`}>
      {STAGES.map((name, i) => (
        <i key={name} data-state={i < stage ? "done" : i === stage ? "now" : undefined} />
      ))}
    </span>
  );
}
