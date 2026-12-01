import * as z from "zod";
import type { Collection } from "./types";

const id = z.uuid();
const ref = z.uuid().nullable();
const date = z.iso.date();
const stamp = z.string().min(10).max(40);
const tags = z.array(z.string().trim().min(1).max(40)).max(20);
const text = (max: number) => z.string().max(max);
const name = (max: number) => z.string().trim().min(1).max(max);
const httpUrl = (max: number) =>
  z
    .string()
    .max(max)
    .regex(/^https?:\/\/\S+$/i, "Links must start with http:// or https://.");
const base = { id, created_at: stamp.optional() };

/** What the server accepts for each collection. It mirrors the database checks so bad rows fail with a readable message. */
export const schemas = {
  projects: z.object({
    ...base,
    key: z.string().regex(/^[A-Z][A-Z0-9]{1,5}$/, "Project keys are 2 to 6 capital letters or digits."),
    name: name(120),
    description: text(2000),
    status: z.enum(["idea", "active", "paused", "shipped"]),
    stage: z.int().min(0).max(4),
    progress: z.int().min(0).max(100),
    repo_url: httpUrl(500).nullable(),
    live_url: httpUrl(500).nullable(),
    tags,
    due: date.nullable(),
    sort: z.number(),
  }),
  tasks: z.object({
    ...base,
    project_id: ref,
    number: z.int().min(0),
    title: name(300),
    notes: text(20000),
    status: z.enum(["backlog", "todo", "doing", "review", "done"]),
    priority: z.enum(["low", "normal", "high", "urgent"]),
    due: date.nullable(),
    estimate_min: z.int().min(0).max(10000).nullable(),
    labels: tags,
    done_at: stamp.nullable(),
    sort: z.number(),
    resume_note: text(500),
    resume_at: stamp.nullable(),
  }),
  blocks: z
    .object({
      ...base,
      date,
      start_min: z.int().min(0).max(1439),
      dur_min: z.int().min(5).max(1440),
      kind: z.enum(["focus", "meeting", "learning", "admin", "break", "personal"]),
      title: name(200),
      status: z.enum(["planned", "tentative", "done", "skipped"]),
      project_id: ref,
      task_id: ref,
      after_id: ref,
      notes: text(5000),
    })
    .refine((b) => b.start_min + b.dur_min <= 1440, "Blocks have to end by midnight."),
  events: z.object({
    ...base,
    date,
    start_min: z.int().min(0).max(1439).nullable(),
    title: name(200),
    kind: z.enum(["meeting", "deadline", "release", "personal", "reminder"]),
    project_id: ref,
    notes: text(5000),
  }),
  notes: z.object({ ...base, title: text(200), body: text(100000), project_id: ref, pinned: z.boolean(), tags }),
  links: z.object({ ...base, title: name(200), url: httpUrl(2000), description: text(2000), project_id: ref, tags }),
  people: z.object({
    ...base,
    name: name(120),
    role: text(120),
    company: text(120),
    email: z.union([z.literal(""), z.email().max(320)]),
    url: z.union([z.literal(""), httpUrl(500)]),
    notes: text(10000),
    tags,
    last_contacted: date.nullable(),
    next_follow_up: date.nullable(),
  }),
  files: z.object({
    ...base,
    name: name(255),
    path: z.string().min(1).max(600),
    size: z.int().min(0),
    mime: text(200),
    project_id: ref,
    version: z.int().min(1),
    encrypted: z.boolean(),
    iv: z
      .string()
      .regex(/^[A-Za-z0-9+/]{16}$/)
      .nullable(),
  }),
  interruptions: z.object({
    ...base,
    at: stamp,
    reason: z.enum(["message", "meeting", "person", "bug", "other"]),
    minutes: z.int().min(0).max(480),
    block_id: ref,
    task_id: ref,
    note: text(500),
  }),
  activity: z.object({
    ...base,
    kind: text(40),
    text: z.string().min(1).max(500),
    href: z
      .string()
      .max(500)
      .regex(/^\/([^/\\]|$)/)
      .nullable(),
    read: z.boolean(),
  }),
} satisfies Record<Collection, z.ZodType>;

export const profileSchema = z
  .object({
    full_name: text(120),
    title: text(120),
    workspace_name: name(60),
    focus_goal_hours: z.int().min(1).max(100),
    day_start: z.int().min(0).max(1380),
    day_end: z.int().min(60).max(1440),
    week_start: z.union([z.literal(0), z.literal(1)]),
    density: z.enum(["comfortable", "compact"]),
    onboarded: z.boolean(),
    idle_lock_min: z.union([z.literal(0), z.literal(15), z.literal(30), z.literal(60), z.literal(240)]),
    vault_salt: z
      .string()
      .regex(/^[A-Za-z0-9+/]{22}==$/)
      .nullable(),
    vault_check: z.string().min(40).max(200).nullable(),
    rollover: z.enum(["ask", "auto", "off"]),
    review_reminder: z.boolean(),
  })
  .refine((p) => p.day_end > p.day_start, "The day has to end after it starts.");

/** Only what changed between two snapshots of the workspace. This is all that is sent to the server. */
export type Changes = {
  upsert: Partial<Record<Collection, unknown[]>>;
  remove: Partial<Record<Collection, string[]>>;
  profile?: unknown;
};
