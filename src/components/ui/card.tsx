import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./icon";
import styles from "./card.module.css";

export function Card({ dark, className, ...rest }: { dark?: boolean } & HTMLAttributes<HTMLElement>) {
  return <section className={cx(styles.card, dark && styles.dark, className)} {...rest} />;
}

export function CardHeader({ title, sub, id, children }: { title: ReactNode; sub?: ReactNode; id?: string; children?: ReactNode }) {
  return (
    <header className={styles.head}>
      <div>
        <h2 id={id}>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className={styles.tools}>{children}</div>}
    </header>
  );
}

export function PageHeader({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className={styles.page}>
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className={styles.tools}>{children}</div>}
    </header>
  );
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}>
        <Icon name={icon} size={22} />
      </span>
      <h3>{title}</h3>
      {children}
    </div>
  );
}
