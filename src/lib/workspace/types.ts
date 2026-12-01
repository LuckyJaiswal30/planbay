import type { Database } from "@/lib/database.types";

export type ProjectStatus = "idea" | "active" | "paused" | "shipped";
export type TaskStatus = "backlog" | "todo" | "doing" | "review" | "done";
export type Priority = "low" | "normal" | "high" | "urgent";
export type BlockKind = "focus" | "meeting" | "learning" | "admin" | "break" | "personal";
export type BlockStatus = "planned" | "tentative" | "done" | "skipped";
export type EventKind = "meeting" | "deadline" | "release" | "personal" | "reminder";
export type InterruptReason = "message" | "meeting" | "person" | "bug" | "other";

type Tables = Database["public"]["Tables"];
/** A row as the browser sees it: the owner is implied, updated_at is kept by the database, and checked text columns get their exact values. */
type Row<T extends keyof Tables, Exact = object> = Omit<Tables[T]["Row"], "user_id" | "updated_at" | keyof Exact> & Exact;

export type Profile = Omit<Tables["profiles"]["Row"], "created_at" | "updated_at" | "backed_up_at" | "density" | "rollover"> & {
  density: "comfortable" | "compact";
  rollover: "ask" | "auto" | "off";
};
export type Project = Row<"projects", { status: ProjectStatus }>;
export type Task = Row<"tasks", { status: TaskStatus; priority: Priority }>;
export type Block = Row<"blocks", { kind: BlockKind; status: BlockStatus }>;
export type CalEvent = Row<"events", { kind: EventKind }>;
export type Note = Row<"notes"> & { updated_at?: string };
export type LinkItem = Row<"links">;
export type Person = Row<"people">;
export type FileItem = Row<"files"> & { updated_at?: string };
export type Interruption = Row<"interruptions", { reason: InterruptReason }>;
export type Activity = Row<"activity">;

export type RowOf = {
  projects: Project;
  tasks: Task;
  blocks: Block;
  events: CalEvent;
  notes: Note;
  links: LinkItem;
  people: Person;
  files: FileItem;
  interruptions: Interruption;
  activity: Activity;
};

/** Order matters: rows are saved in this order and deleted in reverse, so references always point at something that exists. */
export const COLLECTIONS = ["projects", "tasks", "blocks", "events", "notes", "links", "people", "files", "interruptions", "activity"] as const satisfies (keyof RowOf)[];
export type Collection = (typeof COLLECTIONS)[number];

export type Workspace = { profile: Profile } & { [K in Collection]: RowOf[K][] };

export type DateRange = { from: string; to: string };

export const STAGES = ["Idea", "Plan", "Build", "Test", "Ship"] as const;

export const PROJECT_STATUS: Record<ProjectStatus, string> = { idea: "Idea", active: "Active", paused: "Paused", shipped: "Shipped" };

export const TASK_STATUS: Record<TaskStatus, string> = { backlog: "Backlog", todo: "To do", doing: "In progress", review: "Review", done: "Done" };
export const TASK_STATUSES = Object.keys(TASK_STATUS) as TaskStatus[];

export const PRIORITY: Record<Priority, string> = { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" };
export const PRIORITY_RANK: Record<Priority, number> = { low: 0, normal: 1, high: 2, urgent: 3 };

export const BLOCK_KIND: Record<BlockKind, string> = { focus: "Focus", meeting: "Meeting", learning: "Learning", admin: "Admin", break: "Break", personal: "Personal" };
export const BLOCK_STATUS: Record<BlockStatus, string> = { planned: "Planned", tentative: "Tentative", done: "Done", skipped: "Skipped" };

export const EVENT_KIND: Record<EventKind, string> = { meeting: "Meeting", deadline: "Deadline", release: "Release", personal: "Personal", reminder: "Reminder" };

export const INTERRUPT_REASON: Record<InterruptReason, string> = {
  message: "A message",
  meeting: "A meeting",
  person: "Someone stopped by",
  bug: "A bug or fire",
  other: "Something else",
};
