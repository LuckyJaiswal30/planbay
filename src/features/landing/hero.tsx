import Link from "next/link";
import type { CSSProperties } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClass } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import styles from "./landing.module.css";

const INNER: IconName[] = ["planner", "tasks", "calendar", "repo"];
const OUTER: { icon: IconName; text: string }[] = [
  { icon: "check", text: "API-12 shipped" },
  { icon: "focus", text: "Focus 19.5h" },
  { icon: "repo", text: "PR #42 merged" },
  { icon: "refresh", text: "Moved to tomorrow" },
  { icon: "pin", text: "Where you left off" },
];

const at = (i: number, count: number) => ({ "--a": `${(360 / count) * i}deg` }) as CSSProperties;

/**
 * The opening: the pitch on one side and a calm orbit of Planbay's pieces on the other, over light rays
 * and a slowly moving grid floor. It's HTML and CSS only, so it draws on the first paint even on a slow
 * connection, and reduced motion stops it.
 */
export function Hero() {
  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.heroBg} aria-hidden="true">
        <i className={styles.rays} />
        <i className={styles.floor} />
      </div>
      <div className={styles.copy}>
        <h1 id="hero-title">Plan the week. Ship the work.</h1>
        <p>
          Planbay is a free workspace for developers and anyone with a busy week. Your tasks, meetings and pull requests become one plan that keeps itself up to date as the week
          happens.
        </p>
        <div className={styles.actions}>
          <Link href="/signup" className={buttonClass({ variant: "primary", size: "lg" })}>
            Get started free
          </Link>
          <Link href="#features" className={buttonClass({ size: "lg" })}>
            See the features
          </Link>
        </div>
        <ul className={styles.promises}>
          {["Free to use", "A private workspace for every account", "Works on your phone"].map((p) => (
            <li key={p}>
              <Icon name="check" size={14} />
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.orbit} aria-hidden="true">
        <div className={styles.ring}>
          {OUTER.map((o, i) => (
            <span key={o.text} className={styles.item} style={at(i, OUTER.length)}>
              <span className={styles.upright}>
                <span className={`${styles.chip} glass`}>
                  <Icon name={o.icon} size={14} />
                  {o.text}
                </span>
              </span>
            </span>
          ))}
        </div>
        <div className={`${styles.ring} ${styles.inner}`}>
          {INNER.map((icon, i) => (
            <span key={icon} className={styles.item} style={at(i, INNER.length)}>
              <span className={styles.upright}>
                <span className={styles.orbitIcon}>
                  <Icon name={icon} size={20} />
                </span>
              </span>
            </span>
          ))}
        </div>
        <div className={styles.core}>
          <BrandMark size={40} />
          <b>Planbay</b>
        </div>
      </div>
    </section>
  );
}
