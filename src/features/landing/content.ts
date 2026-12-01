import type { IconName } from "@/components/ui/icon";

export const PILLARS: { icon: IconName; title: string; body: string }[] = [
  { icon: "planner", title: "Plan", body: "Lay your week out in focus blocks around meetings, and pull in the tasks that matter." },
  { icon: "focus", title: "Focus", body: "The Now card shows what's on and how long is left. Interruptions get logged, not lost." },
  { icon: "check", title: "Ship", body: "Pull requests move your cards, and Friday's review is written from what really happened." },
];

export const HUB: { icon: IconName; label: string; x: number; y: number }[] = [
  { icon: "repo", label: "GitHub", x: 12, y: 22 },
  { icon: "planner", label: "Planner", x: 88, y: 22 },
  { icon: "tasks", label: "Tasks", x: 8, y: 62 },
  { icon: "calendar", label: "Calendar", x: 92, y: 62 },
  { icon: "library", label: "Notes and files", x: 26, y: 92 },
  { icon: "reports", label: "Reports", x: 74, y: 92 },
];

export const STEPS = [
  { title: "Create your account", body: "Free, with email, Google or GitHub. You get a private workspace and can load a sample week to look around." },
  { title: "Plan your week", body: "Drag focus blocks around your meetings, give tasks keys like API-12 and connect your GitHub repository." },
  { title: "Work, then ship", body: "Follow the Now card through the day. Cards move as pull requests merge, and Friday's review drafts itself." },
];

export const COMPARE: [string, string][] = [
  ["Tasks in one app, calendar in another, notes in a third", "One plan with your tasks, meetings, notes and files"],
  ["A meeting runs long and the rest of the day is wrong", "Blocks after it move to make room on their own"],
  ["Dragging cards to Done after every merge", "Pull requests move the card for you"],
  ["Estimates that are always optimistic", "Estimates corrected by how long work really took"],
  ["Writing Friday's update from memory", "A weekly review drafted from your real numbers"],
  ["Your data used to sell you things", "Private by default, with files encrypted in your browser"],
];

export const FAQ: [string, string][] = [
  ["Is Shipdeck free?", "Yes. Create an account and use everything: the planner, tasks, notes, files, reports and the GitHub automation."],
  ["Who is it for?", "Developers and anyone whose week is a mix of deep work, meetings and things to ship. It works for side projects as well as a day job."],
  ["Can my teammates use it?", "Yes, everyone can sign up. Each person gets their own private workspace; Shipdeck doesn't share plans between accounts."],
  [
    "How does the GitHub automation work?",
    "Add a webhook from Settings to your repository. Mention a task key like API-12 in a commit or pull request and the card moves to In progress, Review and Done on its own.",
  ],
  ["Does it work on my phone?", "Yes. Every page works on a phone, with a tab bar at the bottom, in light and dark mode."],
  ["Can I take my data with me?", "Any time. Export everything as JSON from Settings, export tasks and your week as CSV, download files from the Library, or delete your account."],
  ["How is my data protected?", "Row level security on every table, optional two-step sign-in and passkeys, encrypted files, rate-limited sign-in and alerts for new devices."],
];
