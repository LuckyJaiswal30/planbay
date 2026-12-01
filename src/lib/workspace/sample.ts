import { addDays, startOfWeek } from "@/lib/dates";
import type { Block, BlockKind, CalEvent, LinkItem, Note, Person, Project, Task, Workspace } from "./types";

/** A small deterministic random generator, so the same week always produces the same sample. */
function seeded(seed: string) {
  let x = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => (x = (x * 1103515245 + 12345) >>> 0) / 4294967296;
}

/**
 * A believable workspace for someone trying Shipdeck: three months of history, a planned week and a few
 * projects, tasks, notes, links and people. Everything in it can be edited or deleted.
 */
export function createSample(today: string, startsOn = 1): Omit<Workspace, "profile"> {
  const random = seeded(startOfWeek(today, startsOn));
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
  const day = (offset: number) => addDays(today, offset);
  const stamp = (daysAgo: number, hour = 17) => {
    const d = new Date(`${day(-daysAgo)}T00:00:00`);
    d.setHours(hour);
    return d.toISOString();
  };

  const project = (key: string, name: string, description: string, status: Project["status"], stage: number, progress: number, tags: string[], due: string | null): Project => ({
    id: crypto.randomUUID(),
    key,
    name,
    description,
    status,
    stage,
    progress,
    repo_url: null,
    live_url: null,
    tags,
    due,
    sort: 0,
    created_at: stamp(90),
  });
  const api = project("API", "Payments API", "A small REST API for invoices and refunds, with tests and docs.", "active", 2, 62, ["TypeScript", "Postgres"], day(18));
  const app = project("APP", "Habit app", "A mobile-first habit tracker with streaks and reminders.", "active", 2, 38, ["React", "PWA"], day(32));
  const site = project("SITE", "Portfolio", "A personal site with case studies and writing.", "active", 1, 20, ["Next.js", "Writing"], day(45));
  const cli = project("CLI", "Dotfiles CLI", "A tool to sync dotfiles between machines.", "idea", 0, 5, ["Go"], null);
  const blog = project("BLOG", "Blog series", "A series on building small, reliable APIs.", "paused", 1, 15, ["Writing"], null);
  const projects = [api, app, site, cli, blog].map((p, i) => ({ ...p, sort: i + 1 }));

  let number = 0;
  const task = (
    p: Project | null,
    title: string,
    status: Task["status"],
    priority: Task["priority"],
    due: string | null,
    estimate: number | null,
    labels: string[],
    doneDaysAgo?: number,
  ): Task => ({
    id: crypto.randomUUID(),
    project_id: p?.id ?? null,
    number: ++number,
    title,
    notes: "",
    status,
    priority,
    due,
    estimate_min: estimate,
    labels,
    done_at: doneDaysAgo === undefined ? null : stamp(doneDaysAgo, 14 + (number % 5)),
    sort: number,
    resume_note: "",
    resume_at: null,
    created_at: stamp(40),
  });
  const tasks = [
    {
      ...task(api, "Add idempotency keys to `POST /refunds`", "doing", "high", day(1), 120, ["api"]),
      resume_note: "Next: reuse the stored response when the key repeats",
      resume_at: stamp(1),
    },
    task(api, "Document the error format", "todo", "normal", day(3), 90, ["docs"]),
    task(api, "Rate limit the public endpoints", "todo", "high", day(5), 120, ["security"]),
    task(api, "Refund total off by one cent", "review", "urgent", day(0), 60, ["bug"]),
    task(api, "Plan the v2 webhooks", "backlog", "low", null, 45, ["planning"]),
    task(app, "Streak survives a timezone change", "doing", "high", day(2), 150, ["bug"]),
    task(app, "Weekly summary screen", "review", "normal", day(1), 90, ["ui"]),
    task(app, "Offline mode for check-ins", "todo", "normal", day(6), 180, ["pwa"]),
    task(app, "Dark mode icons", "backlog", "low", null, 60, ["ui"]),
    task(site, "Write the API case study", "todo", "normal", day(9), 180, ["writing"]),
    task(site, "Pick a type scale", "doing", "normal", day(3), 60, ["design"]),
    task(site, "Set up the domain", "backlog", "low", day(20), 30, ["ops"]),
    task(cli, "Compare existing dotfile tools", "backlog", "low", null, 60, ["research"]),
    task(blog, "Draft: errors people can act on", "todo", "low", day(12), 120, ["writing"]),
    task(null, "Renew the domain", "todo", "high", day(-1), 10, ["admin"]),
    task(null, "Inbox zero and weekly review", "todo", "normal", day(4), 30, ["admin"]),
    task(api, "Postgres schema for invoices", "done", "high", day(-2), 120, ["database"], 2),
    task(app, "Reminder notifications", "done", "high", day(-1), 180, ["pwa"], 1),
    task(site, "Wireframe the home page", "done", "normal", day(-3), 120, ["design"], 3),
  ];
  const history = [
    "Fix a flaky test",
    "Tidy the README",
    "Speed up the CI cache",
    "Review a pull request",
    "Add CSV export",
    "Fix a date bug",
    "Polish empty states",
    "Upgrade dependencies",
  ];
  for (let i = 0; i < 26; i++) {
    const ago = 4 + Math.floor(random() * 80);
    tasks.push(task(pick([api, app, site]), history[i % history.length], "done", "normal", day(-ago + (random() < 0.8 ? Math.ceil(random() * 3) : -2)), 60, ["history"], ago));
  }

  const blocks: Block[] = [];
  const block = (
    date: string,
    start: number,
    dur: number,
    kind: BlockKind,
    title: string,
    status: Block["status"],
    p: Project | null = null,
    after: Block | null = null,
    t: Task | null = null,
  ) => {
    const b: Block = {
      id: crypto.randomUUID(),
      date,
      start_min: start,
      dur_min: dur,
      kind,
      title,
      status,
      project_id: p?.id ?? null,
      task_id: t?.id ?? null,
      after_id: after?.id ?? null,
      notes: "",
      created_at: stamp(30),
    };
    blocks.push(b);
    return b;
  };

  const week = startOfWeek(today, startsOn);
  for (let w = 12; w >= 1; w--) {
    for (let d = 0; d < 5; d++) {
      const date = addDays(week, -7 * w + d + (startsOn === 0 ? 1 : 0));
      let start = 9 * 60 + Math.floor(random() * 4) * 30;
      for (let s = 0, sessions = 1 + Math.floor(random() * 3); s < sessions; s++) {
        const dur = pick([60, 90, 120, 150]);
        const p = pick([api, app, site, api]);
        const learning = s === 1 && random() < 0.3;
        block(date, start, dur, learning ? "learning" : "focus", learning ? "Read: Postgres internals" : `${p.name}: deep work`, random() < 0.86 ? "done" : "skipped", p);
        start += dur + 30;
      }
      if (random() < 0.4) block(date, 16 * 60, 45, "meeting", "Team sync", "done");
    }
  }

  for (let d = 0; d < 7; d++) {
    const date = addDays(week, d);
    if (date === today) continue;
    const status = date < today ? "done" : "planned";
    const weekend = [0, 6].includes(new Date(`${date}T00:00:00`).getDay());
    if (weekend) {
      if (d === 5) block(date, 10 * 60, 120, "learning", "Weekend reading: type systems", status);
      continue;
    }
    const morning = block(date, 9 * 60, 120, "focus", d % 2 ? "Payments API: refunds" : "Habit app: streaks", status, d % 2 ? api : app);
    block(date, 11 * 60 + 30, 30, "admin", "Email and issues", status, null, morning);
    block(date, 14 * 60, 90, "focus", d % 2 ? "Habit app: summary" : "Payments API: docs", status, d % 2 ? app : api);
    if (d === 1 || d === 3) block(date, 16 * 60, 45, "meeting", "Team sync", status);
  }

  const plan = block(today, 9 * 60, 30, "admin", "Plan the day", "planned");
  block(today, 9 * 60 + 30, 150, "focus", "Idempotency keys", "planned", api, plan, tasks[0]);
  block(today, 12 * 60 + 30, 60, "break", "Lunch and a walk", "planned");
  const bug = block(today, 13 * 60 + 30, 60, "focus", "Fix the refund rounding", "planned", api, null, tasks[3]);
  block(today, 14 * 60 + 30, 90, "focus", "Streak timezone bug", "planned", app, bug, tasks[5]);
  block(today, 16 * 60 + 15, 45, "meeting", "Design review", "tentative");
  block(today, 17 * 60 + 15, 60, "learning", "Read: HTTP caching", "planned");

  const event = (date: string, start: number | null, title: string, kind: CalEvent["kind"], p: Project | null = null): CalEvent => ({
    id: crypto.randomUUID(),
    date,
    start_min: start,
    title,
    kind,
    project_id: p?.id ?? null,
    notes: "",
    created_at: stamp(10),
  });
  const events = [
    event(day(0), 16 * 60 + 15, "Design review", "meeting"),
    event(day(2), null, "Habit app beta", "deadline", app),
    event(day(4), 18 * 60, "Local meetup", "personal"),
    event(day(7), 11 * 60, "API review with a friend", "meeting", api),
    event(day(10), null, "Publish: errors people can act on", "release", blog),
    event(day(14), null, "Domain renewal", "reminder"),
    event(day(18), null, "Payments API 1.0", "release", api),
    event(day(-3), 15 * 60, "Kick-off", "meeting"),
  ];

  const note = (title: string, body: string, p: Project | null, pinned: boolean, tags: string[], ago: number): Note => ({
    id: crypto.randomUUID(),
    title,
    body,
    project_id: p?.id ?? null,
    pinned,
    tags,
    created_at: stamp(ago),
  });
  const notes = [
    note("Ideas", "- Import GitHub issues as tasks\n- A focus timer on the Now card\n- Weekly email summary\n- Share a read-only week", null, true, ["ideas"], 2),
    note("API checklist", "1. Every endpoint has a test\n2. Errors say what to fix\n3. Idempotency on every POST\n4. Rate limits documented", api, true, ["checklist"], 5),
    note("Weekly review template", "What shipped?\nWhat slipped and why?\nWhat is the one thing for next week?\nWho do I owe a reply?", null, false, ["template"], 12),
  ];

  const link = (title: string, url: string, description: string, tags: string[], p: Project | null = null): LinkItem => ({
    id: crypto.randomUUID(),
    title,
    url,
    description,
    project_id: p?.id ?? null,
    tags,
    created_at: stamp(20),
  });
  const links = [
    link("Next.js docs", "https://nextjs.org/docs", "App Router, caching and Server Actions.", ["docs"], site),
    link("PostgreSQL docs", "https://www.postgresql.org/docs/current/", "The manual.", ["docs"], api),
    link("React reference", "https://react.dev/reference/react", "Hooks and APIs.", ["docs"], app),
    link("MDN Web Docs", "https://developer.mozilla.org/", "Web platform reference.", ["docs"]),
  ];

  const person = (name: string, role: string, company: string, tags: string[], last: number, follow: number | null): Person => ({
    id: crypto.randomUUID(),
    name,
    role,
    company,
    email: "",
    url: "",
    notes: "",
    tags,
    last_contacted: day(-last),
    next_follow_up: follow === null ? null : day(follow),
    created_at: stamp(60),
  });
  const people = [
    person("Sample: Alex Rivera", "Product lead", "Acme", ["client"], 3, 0),
    person("Sample: Priya Shah", "Engineer", "Open source", ["peer"], 12, 2),
    person("Sample: Sam Okafor", "Designer", "Freelance", ["collaborator"], 30, null),
  ];

  return { projects, tasks, blocks, events, notes, links, people, files: [], interruptions: [], activity: [] };
}
