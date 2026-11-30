import type { ReactNode } from "react";
import { Icon } from "./icon";
import styles from "./layout.module.css";

export function Toolbar({ children, end }: { children: ReactNode; end?: ReactNode }) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.group}>{children}</div>
      {end}
    </div>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>{children}</table>
    </div>
  );
}

export type Sort<K extends string> = { key: K; dir: 1 | -1 };

export function SortHeader<K extends string>({ id, label, sort, onSort }: { id: K; label: string; sort: Sort<K>; onSort: (sort: Sort<K>) => void }) {
  const active = sort.key === id;
  return (
    <th aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort({ key: id, dir: active ? (sort.dir === 1 ? -1 : 1) : 1 })}>
        {label}
        <Icon name="sort" size={13} />
      </button>
    </th>
  );
}

export function CheckButton({ checked, label, onToggle }: { checked: boolean; label: string; onToggle: () => void }) {
  return (
    <button type="button" className={styles.check} role="checkbox" aria-checked={checked} aria-label={label} onClick={onToggle}>
      {checked && <Icon name="check" size={13} />}
    </button>
  );
}

export const SectionLabel = ({ children }: { children: ReactNode }) => <div className={styles.section}>{children}</div>;

export const Row = ({ children }: { children: ReactNode }) => <div className={styles.row}>{children}</div>;

export function Meta({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className={styles.meta}>
      {items.map(([term, detail]) => (
        <div key={term} style={{ display: "contents" }}>
          <dt>{term}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export const rowLinkClass = styles.rowLink;

export type MiniItem = { id: string; start: ReactNode; title: ReactNode; end?: ReactNode; onClick: () => void };

/** A compact clickable list, used inside drawers for related tasks, blocks and files. */
export function MiniList({ items, empty }: { items: MiniItem[]; empty: string }) {
  if (!items.length) return <p className={styles.note}>{empty}</p>;
  return (
    <ul className={styles.mini}>
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={item.onClick}>
            <span>{item.start}</span>
            <b>{item.title}</b>
            {item.end ?? <i />}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Tiles({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className={styles.tiles}>
      {items.map(([label, value]) => (
        <div key={label} className={styles.tile}>
          <small>{label}</small>
          <b>{value}</b>
        </div>
      ))}
    </div>
  );
}

export const Note = ({ children }: { children: ReactNode }) => <p className={styles.note}>{children}</p>;
