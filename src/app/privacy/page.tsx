import type { Metadata } from "next";
import { Contact, LegalPage } from "@/features/legal/legal-page";
import { serverEnv } from "@/server/env";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Shipdeck collects, why, who processes it, and how to export or delete it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const email = serverEnv().CONTACT_EMAIL;
  return (
    <LegalPage title="Privacy policy">
      <p>
        Shipdeck is a free workspace for planning your week, tracking projects and tasks, and keeping notes, links and files. This policy explains what we collect, why, and what
        you can do about it. We don&apos;t sell your data, show ads or use your workspace to train anything.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Your account:</b> your email address, the name you give us, and a password stored only as a secure hash. If you sign in with Google or GitHub, we receive your email
          address and name from them.
        </li>
        <li>
          <b>Your workspace:</b> everything you add, such as projects, tasks, time blocks, events, notes, links, people, interruptions and settings, and the files you upload.
        </li>
        <li>
          <b>Security records:</b> sign-ins and changes to how your account is protected, with the IP address and browser they came from, so you can spot activity that wasn&apos;t
          you. We also store a fingerprint (a one-way hash) of a random cookie to recognise browsers you&apos;ve used before.
        </li>
        <li>
          <b>Passkeys and two-step sign-in:</b> the public part of your passkeys and the settings for your authenticator app. Private keys never leave your device.
        </li>
      </ul>

      <h2>What we don&apos;t collect</h2>
      <ul>
        <li>No analytics, tracking pixels or advertising cookies.</li>
        <li>No payment details. Shipdeck is free.</li>
        <li>No content of files you encrypt with the file vault: they are encrypted in your browser before upload and we never see the passphrase or the key.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run your workspace and keep it in sync between your devices.</li>
        <li>To keep your account safe: rate limiting sign-in attempts, checking new passwords against known data breaches, and alerting you to sign-ins from new browsers.</li>
        <li>To send the emails you need: confirming your address, resetting your password and, if enabled, new sign-in alerts.</li>
        <li>To keep daily backups so your data can be recovered.</li>
      </ul>

      <h2>Who processes it</h2>
      <ul>
        <li>
          <b>Supabase</b> stores the database, files and backups, and runs sign-in.
        </li>
        <li>
          <b>Vercel</b> hosts the website and the code that runs it.
        </li>
        <li>
          <b>Resend</b> delivers our emails, if they are set up.
        </li>
        <li>
          <b>Have I Been Pwned</b> is asked whether a new password has appeared in a breach. Only the first five characters of a one-way hash of it are sent, never the password.
        </li>
        <li>
          <b>Google and GitHub</b>, only if you choose to sign in with them.
        </li>
      </ul>

      <h2>Cookies and local storage</h2>
      <p>
        We use cookies that are needed to keep you signed in and to recognise your browser for security alerts. Your browser&apos;s local storage remembers preferences such as the
        theme and dismissed reminders. None of these are used for advertising or tracking.
      </p>

      <h2>Who can see your workspace</h2>
      <p>
        Only you. Every account is a separate private workspace, and the database itself refuses to show one account&apos;s data to another. We only look at your data if you ask us
        to help with a problem or if the law requires it.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your workspace and security records are kept until you delete them or your account.</li>
        <li>Daily backups are kept for 7 days; each new backup replaces the oldest.</li>
        <li>When you delete your account, your workspace, files, backups and sign-in are removed straight away.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>
          <b>Export:</b> download everything as JSON from Settings → Data, tasks and your week as CSV, and your files from the Library.
        </li>
        <li>
          <b>Correct:</b> edit anything in your workspace or profile at any time.
        </li>
        <li>
          <b>Delete:</b> delete all your data, or your whole account, from Settings → Data.
        </li>
      </ul>
      <p>Depending on where you live you may have further rights, such as to object to processing or to complain to a data protection authority. Contact us and we&apos;ll help.</p>

      <h2>Security</h2>
      <p>
        Data travels over HTTPS, access is checked on every request, and you can turn on two-step sign-in, passkeys and file encryption. No system is perfectly secure, but
        we&apos;ll tell you promptly if a breach affects your data.
      </p>

      <h2>Children</h2>
      <p>Shipdeck isn&apos;t meant for children under 16, and we don&apos;t knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>If this policy changes in a way that matters, we&apos;ll update the date above and let you know in the app before it takes effect.</p>

      <h2>Contact</h2>
      <p>
        Questions or requests about your data: <Contact email={email} />.
      </p>
    </LegalPage>
  );
}
