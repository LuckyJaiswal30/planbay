import Link from "next/link";
import { Kbd } from "@/components/ui/badges";
import { buttonClass } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { Note } from "@/components/ui/layout";
import styles from "./help.module.css";

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "projects", title: "Add a project", body: "Projects give tasks their keys, like API-12, and group your time and notes." },
  { icon: "planner", title: "Plan the week", body: "Press B or double-click the planner to add focus blocks. Drag them around and later blocks make room." },
  { icon: "focus", title: "Work the block", body: "The Now card counts down the current block. Add 15 minutes or mark it done as you go." },
  { icon: "tasks", title: "Move tasks along", body: "Drag cards across the board from Backlog to Done. Late tasks show up in notifications." },
  { icon: "reports", title: "Review on Friday", body: "Reports show focus hours, what shipped and how often you hit your dates, and can write the review for you." },
];

const FAQ: { group: string; items: [string, string][] }[] = [
  {
    group: "Planning",
    items: [
      [
        "How do blocks push each other?",
        "When a block moves later or gets longer, any block it now overlaps that day moves to start after it, and so does any block set to follow it. Finished blocks never move, and every move can be undone.",
      ],
      ["What counts as focus time?", "Focus and Learning blocks. Planned time shows in the planner; time you mark done fills your reports, streak and activity squares."],
      ["A block is too short to read. How do I see it?", "Hover or tab to it for its full title and time, or zoom the timeline with − and +, or ⌘ and scroll."],
      ["How are task keys made?", "Each project has a short key like API, and its tasks are numbered in order: API-1, API-2. Tasks without a project use TASK."],
    ],
  },
  {
    group: "Automations",
    items: [
      [
        "Why does Plan time suggest a longer block?",
        "Shipdeck compares estimates with the time you logged on finished tasks. If you usually take 1.5× your estimate, new blocks are sized to match, minus time already logged. Reports → Estimates shows the numbers.",
      ],
      [
        "What happens to blocks I didn't finish?",
        "Focus, learning and admin blocks from the last week that were never marked done can move into your first free time, up to a week ahead, skipping weekends. Choose what happens in Settings → Automation.",
      ],
      [
        "How do tasks move from GitHub?",
        "Connect GitHub in Settings → Automation and add the webhook to your repository. A commit mentioning API-12 moves it to In progress, a pull request to Review, and a merge to Done. Tasks never move backwards.",
      ],
      ["What is the interruption log for?", "Press I when something pulls you away. Reports adds up how often it happens, what it costs and the hour it happens most."],
    ],
  },
  {
    group: "Your account",
    items: [
      ["Who can see my workspace?", "Only you. Every account is its own private workspace, enforced by the database itself, so nobody else can see your plans, notes or files."],
      [
        "How do I turn on two-step sign-in?",
        "Settings → Security. Scan the code with an authenticator app such as 1Password or Google Authenticator, then type the 6-digit code. Add a second app as a backup.",
      ],
      [
        "Can I sign in with Touch ID or Face ID?",
        "Yes. Add a passkey in Settings → Security, then choose Sign in with a passkey or pick it from the email field's suggestions. Passkeys added there also count as the two-step check.",
      ],
      ["Why was I signed out?", "Either you chose Sign out everywhere, or auto sign-out is on in Settings → Security and the browser was idle for that long."],
      ["How do I delete my account?", "Settings → Data → Delete my account. It removes your workspace, files, backups and the account itself, and can't be undone."],
    ],
  },
  {
    group: "Data and files",
    items: [
      [
        "What does the file vault do?",
        "It encrypts files in your browser before they upload, with a passphrase only you know. Nobody can reset that passphrase, so keep it somewhere safe.",
      ],
      ["How do I back up?", "Shipdeck saves a copy of your data every day and keeps the newest 7; download them from Settings → Data, or export JSON there any time."],
      [
        "What if someone else signs in?",
        "A sign-in from a browser your account hasn't used before shows up in notifications and your security activity, and may be emailed to you. If it wasn't you, change your password and choose Sign out everywhere.",
      ],
      ["Does it work on my phone?", "Yes, in any browser. When you come back to a tab it loads the latest data unless something is still saving."],
    ],
  },
];

const KEYS: [string, string[]][] = [
  ["Search everything", ["⌘", "K"]],
  ["Show all shortcuts", ["?"]],
  ["Plan a block", ["B"]],
  ["New task", ["T"]],
  ["New project", ["P"]],
  ["New event", ["E"]],
  ["New note", ["N"]],
  ["Log an interruption", ["I"]],
  ["Go to a page", ["G", "letter"]],
];

export function HelpView({ contact }: { contact?: string }) {
  return (
    <>
      <PageHeader title="Help" sub="How Shipdeck works, answers to common questions, and how to reach us." />
      <div className={styles.layout}>
        <div className={styles.side}>
          <Card>
            <CardHeader title="Getting started" />
            <ol className={styles.steps}>
              {STEPS.map((s) => (
                <li key={s.title}>
                  <span>
                    <Icon name={s.icon} />
                  </span>
                  <div>
                    <b>{s.title}</b>
                    <p>{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <CardHeader title="Keyboard" />
            <ul className={styles.keys}>
              {KEYS.map(([label, keys]) => (
                <li key={label}>
                  <span>{label}</span>
                  <span>
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Card dark>
            <CardHeader title="Still stuck?" sub="Questions, bugs and ideas are all welcome." />
            {contact ? (
              <a className={buttonClass({ variant: "primary" })} href={`mailto:${contact}`}>
                <Icon name="mail" size={16} /> Email {contact}
              </a>
            ) : (
              <Note>Support email isn&apos;t set up yet.</Note>
            )}
            <Note>
              Read the <Link href="/privacy">privacy policy</Link> and <Link href="/terms">terms</Link>.
            </Note>
          </Card>
        </div>
        <Card className={styles.faq}>
          <CardHeader title="Questions and answers" />
          {FAQ.map((g) => (
            <section key={g.group}>
              <h3 className={styles.group}>{g.group}</h3>
              {g.items.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </section>
          ))}
        </Card>
      </div>
    </>
  );
}
