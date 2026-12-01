"use client";

import { useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { Button } from "./button";
import { Icon, type IconName } from "./icon";
import { Tag } from "./badges";
import styles from "./form.module.css";

export const controlClass = styles.control;
export const pillSelectClass = styles.pill;

export function SearchField({ value, onChange, label, placeholder }: { value: string; onChange: (value: string) => void; label: string; placeholder?: string }) {
  return (
    <label className={styles.search}>
      <Icon name="search" size={16} />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
    </label>
  );
}

export function Field({ label, hint, className, children }: { label: string; hint?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <label className={cx(styles.field, className)}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function FieldRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}

export function FormMessage({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cx(styles.message, styles[tone])}>
      {children}
    </p>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (value: boolean) => void; label: string; hint?: string }) {
  return (
    <label className={styles.switch}>
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i className={styles.track} aria-hidden="true" />
    </label>
  );
}

type Option<T> = { value: T; label: ReactNode; icon?: IconName };

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  small,
}: {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  label: string;
  small?: boolean;
}) {
  return (
    <div className={cx(styles.segmented, small && styles.small)} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.icon && <Icon name={o.icon} size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function TagInput({
  value,
  onChange,
  label,
  placeholder,
  hideLabel,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  label: string;
  placeholder?: string;
  hideLabel?: boolean;
}) {
  const [text, setText] = useState("");
  const add = () => {
    const tag = text.trim().replace(/,$/, "");
    if (tag && !value.includes(tag) && value.length < 20) onChange([...value, tag]);
    setText("");
  };
  return (
    <div className={styles.field}>
      <span className={hideLabel ? "sr-only" : styles.label}>{label}</span>
      <div className={styles.tags}>
        {value.map((tag) => (
          <Tag key={tag} onRemove={() => onChange(value.filter((t) => t !== tag))}>
            {tag}
          </Tag>
        ))}
        <input
          value={text}
          aria-label={label}
          placeholder={value.length ? "" : placeholder}
          onChange={(e) => setText(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
        />
      </div>
    </div>
  );
}

export function Stepper({ label, value, onStep, step = 1 }: { label: string; value: ReactNode; onStep: (delta: number) => void; step?: number }) {
  return (
    <div className={styles.stepper}>
      <span>{label}</span>
      <b>{value}</b>
      <Button size="sm" icon="minus" aria-label={`Less ${label.toLowerCase()}`} onClick={() => onStep(-step)} />
      <Button size="sm" icon="plus" aria-label={`More ${label.toLowerCase()}`} onClick={() => onStep(step)} />
    </div>
  );
}

type Commit = { value: string; onCommit: (value: string) => void };

/** A text input that saves when it loses focus or Enter is pressed, and restores the saved value on Escape. */
export function CommitInput({ value, onCommit, ...rest }: Commit & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange">) {
  return (
    <input
      key={value}
      {...rest}
      defaultValue={value}
      onBlur={(e) => e.target.value !== value && onCommit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") e.currentTarget.value = value;
      }}
    />
  );
}

export function CommitTextarea({ value, onCommit, ...rest }: Commit & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange">) {
  return <textarea key={value} {...rest} defaultValue={value} onBlur={(e) => e.target.value !== value && onCommit(e.target.value)} />;
}
