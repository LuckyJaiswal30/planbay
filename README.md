# Shipdeck

A free workspace for developers: plan the week in focus blocks, track projects and tasks, keep notes, links and files, and see what you ship. Anyone can sign up, and every account is its own private workspace, kept apart by row level security in the database.

Built with Next.js 16 (App Router), React 19.3 with the React Compiler, TypeScript, Supabase (Postgres, Auth, Storage) and zod. Styling is plain CSS: design tokens plus a CSS module next to each component. There are no UI libraries; the landing page adds only Lenis for smooth scrolling. Everything runs on free plans: Supabase Free and Vercel Hobby.

## What it does

| Page     | What you can do                                                                                                                                                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Overview | The week at a glance: what's on now (timer, +15 min, Done, Interrupted), the week in numbers, this week's timeline, project progress, tasks due next, the pinned note, an activity heatmap, what's coming up and your streak. New accounts can load a sample workspace.                    |
| Planner  | Plan the week in time blocks. Drag to move (across days too), drag an edge to resize, double-click to add, or use the arrow keys. Later blocks make room and linked blocks follow. Timeline or agenda, filters, the day in numbers, the weekly focus goal, unplanned tasks and CSV export. |
| Calendar | A month or list view of events, task due dates and project targets, with the selected day and the deadlines ahead.                                                                                                                                                                         |
| Tasks    | A five-column board with drag and drop, quick add and keyboard moves, or a sortable list. Keys like `API-12`, search, filters and CSV export.                                                                                                                                              |
| Projects | Cards with stages, progress, tasks done and focus logged. The drawer holds stages, links, open tasks and planned time.                                                                                                                                                                     |
| Library  | Markdown notes (autosave, pin, tags, checklists, download), saved links, and private file uploads with versions and an optional encrypted vault.                                                                                                                                           |
| People   | Contacts with follow-up dates and a one-click "Talked today".                                                                                                                                                                                                                              |
| Reports  | Focus hours, tasks shipped, on-time rate and meetings over 6 or 12 weeks, time by project and kind, estimate accuracy, interruptions, a 26-week heatmap and CSV export.                                                                                                                    |
| Settings | Profile, workspace, automation, appearance, data (export, backups, delete data, delete account) and security (two-step sign-in, passkeys, file vault, sessions, password, security log).                                                                                                   |
| Help     | Getting started, answers, shortcuts and a support address.                                                                                                                                                                                                                                 |

### Automations

| Feature              | What it does                                                                                                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where you left off   | A one-line next step on each task, asked for when you finish a block and shown the next time you work on it.                                                                                          |
| Rollover             | Unfinished focus, learning and admin blocks from the last week move into the first free time, up to a week ahead, skipping weekends. Ask me, Move them or Leave them. `src/lib/workspace/rollover.ts` |
| Estimate calibration | Compares finished tasks' estimates with time logged over 12 weeks. Reports shows the factor, and Plan time sizes new blocks with it. `src/lib/workspace/insights.ts`                                  |
| Interruptions        | Press `I` to log what pulled you away and what it cost. Reports adds them up by reason and hour.                                                                                                      |
| Weekly review        | Reports → Write weekly review drafts a Markdown note from the week, with a reminder from Friday at 14:00. `src/lib/workspace/review.ts`                                                               |
| GitHub               | A signed webhook moves tasks forward from commits, pull requests and merges that mention their key. `src/lib/github.ts`                                                                               |

Everywhere: ⌘K search, `?` for shortcuts, `G` then a letter to jump, `B T P E N` to create, Undo on every change, notifications, light and dark themes, and a phone layout with a bottom tab bar.

## Run it locally

You need Node 24+ and Docker.

```bash
npm install
npx supabase start
cp .env.example .env.local
npm run dev
```

`supabase start` prints a publishable key and a secret key; put them in `.env.local`. Open http://localhost:3000 (use `localhost`, not `127.0.0.1`, so passkeys work), create an account, and confirm it from the local inbox at http://127.0.0.1:54324. Supabase Studio is at http://127.0.0.1:54323.

## Scripts

| Command                                   | What it does                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------- |
| `npm run dev`                             | Development server                                                      |
| `npm run build` / `npm start`             | Production build and server                                             |
| `npm test`                                | Unit tests (Vitest)                                                     |
| `npm run test:e2e`                        | Browser tests (Playwright) against a build and the local Supabase stack |
| `npm run lint` / `npm run typecheck`      | ESLint and TypeScript                                                   |
| `npm run format` / `npm run format:check` | Prettier                                                                |
| `npm run db:types`                        | Regenerate `src/lib/database.types.ts` from the local database          |

## Go live (free)

### 1. Supabase

1. Create a project at supabase.com (Free plan) and push the schema:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
2. In the dashboard, match `supabase/config.toml`:
   - **Authentication → URL Configuration:** Site URL = your domain. Add `https://<your-domain>/auth/confirm` and `https://<your-domain>/auth/callback` as redirect URLs.
   - **Authentication → Providers → Email:** keep "Confirm email" on, minimum password length 10, and turn on "Require current password when updating".
   - **Authentication → Hooks:** a "Before User Created" Postgres hook on `public.before_user_created`, and a "Custom Access Token" hook on `public.custom_access_token`.
   - **Authentication → Multi-Factor:** TOTP (authenticator apps) on.
   - **Authentication → Passkeys:** on, with the Relying Party ID set to your final domain and your site as the origin. Choose the domain first: changing it later stops every saved passkey from working.
   - **Authentication → Emails → Templates:** paste each file from `supabase/templates/` with the subject from `config.toml`, and turn on the "password changed" notification.
   - **Authentication → Emails → SMTP:** use Resend's free SMTP (`smtp.resend.com`, 100 emails a day). The built-in sender only sends a few emails an hour, which isn't enough for sign-ups.
   - Optional: **Attack Protection → CAPTCHA** with Cloudflare Turnstile (free) to slow bots.
   - Keep the `pg_graphql` extension off; the app doesn't use GraphQL.
3. To pause new sign-ups without a deploy: `update auth_switches set signups_open = false;` in the SQL editor (`true` reopens).

### 2. Vercel

Import the repository and set these environment variables:

| Variable                               | Value                                                    |
| -------------------------------------- | -------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Project Settings → API                                   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys                              |
| `SUPABASE_SECRET_KEY`                  | Project Settings → API Keys (`sb_secret_…`, server only) |
| `SITE_URL`                             | `https://your-domain`                                    |
| `CRON_SECRET`                          | Any random string of 16+ characters                      |
| `CONTACT_EMAIL`                        | The support address shown on Help, Privacy and Terms     |
| `RESEND_API_KEY`, `ALERT_FROM`         | Optional, for new-device alert emails                    |

`SITE_URL`, `CRON_SECRET` and `CONTACT_EMAIL` are required in production. `vercel.json` runs `/api/cron/daily` once a day: it keeps a free Supabase project from pausing, saves a JSON backup of each account (newest 7 kept), and clears expired rate limits.

### 3. Optional sign-in providers

- **Google:** Google Cloud Console → Google Auth Platform → Clients → Web application. Authorized JavaScript origin: your site. Redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`. Paste the client ID and secret into Supabase → Authentication → Providers → Google.
- **GitHub:** GitHub → Settings → Developer settings → OAuth Apps. Callback URL: the same Supabase callback. Paste the ID and a new secret into Supabase → Providers → GitHub. (This is separate from the task webhook in Settings → Automation.)

The buttons appear on their own once a provider is on. Locally, set `enabled = true` under `[auth.external.google]` or `[auth.external.github]` in `supabase/config.toml`, export the matching `SUPABASE_AUTH_EXTERNAL_…` variables and restart Supabase.

### Free-plan limits

Supabase Free: 50,000 monthly active users, a 500 MB database and 1 GB of file storage shared by all accounts (each account also has its own quota, `profiles.storage_quota`, 500 MB by default). Vercel Hobby is for non-commercial use; if Shipdeck ever charges money, move to a paid plan.

## Security

| Layer            | What protects you                                                                                                                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data             | Every table belongs to its owner through row level security, set up by `private.own_table()`. The `anon` role has no grants at all. Members can only change their own settings columns, never their quota.                    |
| Sign-in          | Rate limits per IP and per IP plus email, stored in Postgres as HMACs. New passwords need 10 characters and are checked against Have I Been Pwned with k-anonymity. Changing a password needs the current one.                |
| Two-step sign-in | Authenticator apps. A restrictive policy on every table and on Storage blocks a password-only session from reading or writing anything, and the proxy sends it to `/verify`.                                                  |
| Passkeys         | Touch ID, Face ID and Windows Hello. A passkey added from a fully signed-in session is trusted, and a user-verified sign-in with it counts as the second step.                                                                |
| Sessions         | Optional sign-out after 15 minutes to 4 hours idle, sign out everywhere, a security log with browser and IP, and alerts for sign-ins from new browsers.                                                                       |
| Account          | Delete everything, or the whole account, from Settings. Deleting the account needs the email typed out and a sign-in within 15 minutes.                                                                                       |
| Files            | Private bucket, one folder per account, a safe list of types (anything that could run in a browser is stored as plain bytes), real sizes read from Storage, per-account quotas, and an optional in-browser AES-256-GCM vault. |
| Integrations     | The GitHub webhook needs a valid HMAC-SHA256 signature, accepts each delivery once, is rate limited and only touches the owner's rows.                                                                                        |
| Pages            | A fresh nonce on every request with a strict Content Security Policy, HSTS, nosniff, no framing and a locked-down Permissions-Policy. Workspaces aren't indexed.                                                              |
| Supply chain     | Dependabot updates, and CI runs `npm audit`, lint, types, unit tests, a build and the browser tests on every push.                                                                                                            |

## How it fits together

```
supabase/migrations/   schema, row level security, storage, auth hooks
supabase/templates/    branded auth emails
src/proxy.ts           session refresh, route rules, two-step gate, CSP nonce
src/app/               routes only: (app) workspace, (auth) sign-in, welcome, privacy, terms, api
src/features/<name>/   one folder per area: components, hooks and a CSS module
src/components/ui/     shared components, each with its own CSS module
src/lib/               pure logic with unit tests next to it (dates, scheduling, stats, markdown…)
src/server/            server-only code: env, session, actions, security, maintenance
src/styles/            design tokens and base styles
e2e/                   Playwright tests
```

- **Saving:** every change goes through `update()` in `src/features/workspace/store.tsx`. It applies at once, works out what changed and sends only that to the `persist` action, which checks the session, validates each row with zod and writes through row level security. A failed save rolls back with a readable error.
- **Rendering:** every page renders per request, which the nonce-based CSP needs. The workspace renders in the browser because dates depend on the visitor's time zone.

## Adding a feature

1. Add a migration under `supabase/migrations/` that creates the table and calls `select private.own_table('<name>');`. New member settings on `profiles` must also be added to the column grant in `20261201210000_profile_columns.sql`'s pattern. Run `npx supabase migration up`, then `npm run db:types`.
2. Add the collection to `COLLECTIONS` and its type in `src/lib/workspace/types.ts`, and a zod schema in `src/lib/workspace/schema.ts`. Saving, undo and rollback then just work.
3. Build `src/features/<name>/` reading `useWorkspace()`, add `src/app/(app)/<route>/page.tsx` and an entry in `src/features/shell/nav.ts`.

## Credits

Built by Lucky Jaiswal, with Claude (Anthropic) as a pair programmer through Claude Code.

## License

All rights reserved. The code is public to read, but it may not be used, copied, modified or hosted without written permission. See [LICENSE](LICENSE).
