"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FieldRow, FormMessage, Switch } from "@/components/ui/form";
import { Icon, type IconName } from "@/components/ui/icon";
import { SectionLabel } from "@/components/ui/layout";
import { switchTheme, useTheme } from "@/features/shell/theme";
import { useWorkspace } from "@/features/workspace/store";
import { formatTime, parseTime } from "@/lib/dates";
import { centerOf } from "@/lib/motion";
import type { ThemeChoice } from "@/lib/theme";
import type { Profile } from "@/lib/workspace/types";
import styles from "./settings.module.css";

export function ProfileTab() {
  const { ws, account, update } = useWorkspace();
  const [name, setName] = useState(ws.profile.full_name);
  const [title, setTitle] = useState(ws.profile.title);
  const dirty = name !== ws.profile.full_name || title !== ws.profile.title;
  return (
    <Card>
      <CardHeader title="Profile" sub="Shown in the greeting and the account menu" />
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          update(
            (d) => {
              d.profile.full_name = name.trim();
              d.profile.title = title.trim();
              return "Profile saved";
            },
            { undo: true },
          );
        }}
      >
        <FieldRow>
          <Field label="Name">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
          </Field>
          <Field label="What you do">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Frontend developer" />
          </Field>
        </FieldRow>
        <Field label="Email" hint="The address you sign in with.">
          <input value={account.email} readOnly />
        </Field>
        <div className={styles.actions}>
          <Button
            disabled={!dirty}
            onClick={() => {
              setName(ws.profile.full_name);
              setTitle(ws.profile.title);
            }}
          >
            Discard
          </Button>
          <Button type="submit" variant="primary" disabled={!dirty}>
            Save profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

const workspaceForm = (p: Profile) => ({
  name: p.workspace_name,
  start: formatTime(p.day_start),
  end: p.day_end === 1440 ? "23:59" : formatTime(p.day_end),
  week: String(p.week_start),
  goal: String(p.focus_goal_hours),
});

export function WorkspaceTab() {
  const { ws, update } = useWorkspace();
  const saved = workspaceForm(ws.profile);
  const [form, setForm] = useState(saved);
  const dirty = (Object.keys(saved) as (keyof typeof saved)[]).some((k) => form[k] !== saved[k]);
  const start = parseTime(form.start);
  const end = form.end === "23:59" ? 1440 : parseTime(form.end);
  const goal = Number(form.goal);
  const valid = form.name.trim().length > 0 && end >= start + 120 && goal >= 1 && goal <= 100;
  return (
    <Card>
      <CardHeader title="Workspace" sub="How the planner and reports work for you" />
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          update(
            (d) => {
              Object.assign(d.profile, {
                workspace_name: form.name.trim(),
                day_start: start,
                day_end: end,
                week_start: form.week === "0" ? 0 : 1,
                focus_goal_hours: Math.round(goal),
              });
              return "Workspace settings saved";
            },
            { undo: true },
          );
        }}
      >
        <Field label="Workspace name" hint="Shown in the phone menu and on the welcome screen">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} />
        </Field>
        <FieldRow>
          <Field label="Planner starts">
            <input type="time" step={1800} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
          </Field>
          <Field label="Planner ends">
            <input type="time" step={1800} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
          </Field>
        </FieldRow>
        {end < start + 120 && <FormMessage tone="error">The planner needs at least two hours between start and end.</FormMessage>}
        <FieldRow>
          <Field label="Weeks start on">
            <select value={form.week} onChange={(e) => setForm({ ...form, week: e.target.value })}>
              <option value="1">Monday</option>
              <option value="0">Sunday</option>
            </select>
          </Field>
          <Field label="Weekly focus goal (hours)">
            <input type="number" min={1} max={100} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} />
          </Field>
        </FieldRow>
        <div className={styles.actions}>
          <Button disabled={!dirty} onClick={() => setForm(saved)}>
            Discard
          </Button>
          <Button type="submit" variant="primary" disabled={!valid || !dirty}>
            Save workspace
          </Button>
        </div>
      </form>
    </Card>
  );
}

const THEMES: { value: ThemeChoice; label: string; icon: IconName }[] = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "Match system", icon: "monitor" },
];

export function AppearanceTab() {
  const { ws, update } = useWorkspace();
  const { choice } = useTheme();
  return (
    <Card>
      <CardHeader title="Theme" sub="Saved on this device" />
      <div className={styles.themes} role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={choice === t.value}
            className={styles.theme}
            onClick={(e) => switchTheme(t.value, centerOf(e.currentTarget))}
          >
            <span className={styles.preview} data-theme={t.value} aria-hidden="true">
              <i />
              <i />
            </span>
            <span className={styles.themeLabel}>
              <Icon name={t.icon} size={15} />
              {t.label}
            </span>
          </button>
        ))}
      </div>
      <SectionLabel>Density</SectionLabel>
      <Switch
        checked={ws.profile.density === "compact"}
        onChange={(compact) => update((d) => void (d.profile.density = compact ? "compact" : "comfortable"))}
        label="Compact layout"
        hint="Tighter cards, rows and planner on every device you sign in to."
      />
    </Card>
  );
}
