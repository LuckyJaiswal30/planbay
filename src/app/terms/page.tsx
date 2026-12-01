import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/features/legal/legal-page";
import { serverEnv } from "@/server/env";

export const metadata: Metadata = { title: "Terms of service", description: "The terms for using Shipdeck.", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  const email = serverEnv().CONTACT_EMAIL;
  return (
    <LegalPage title="Terms of service">
      <p>
        These terms apply when you use Shipdeck. By creating an account you agree to them. Please also read the <Link href="/privacy">privacy policy</Link>, which explains how we
        handle your data.
      </p>

      <h2>The service</h2>
      <p>
        Shipdeck is a free workspace for planning, tasks, notes and files. We may add, change or remove features over time. We&apos;ll try to give notice before removing anything
        significant.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You need to be at least 16 and give a real email address you can confirm.</li>
        <li>Keep your password, authenticator app and passkeys safe. You&apos;re responsible for what happens in your account.</li>
        <li>One person per account. Accounts are private workspaces and can&apos;t be shared.</li>
      </ul>

      <h2>Your content</h2>
      <p>
        What you put in Shipdeck stays yours. You give us permission only to store, process and display it so the service can work for you. You&apos;re responsible for having the
        right to upload what you upload.
      </p>

      <h2>Fair use</h2>
      <p>
        Don&apos;t use Shipdeck to break the law, store malware or illegal content, harass anyone, attack or overload the service, get around its limits or security, or access
        other people&apos;s accounts. Each account has a storage limit, currently 500 MB of files.
      </p>

      <h2>Ending things</h2>
      <p>
        You can delete your account at any time from Settings → Data. We may suspend or close accounts that break these terms or put the service or other people at risk, and will
        tell you why when we can.
      </p>

      <h2>No warranty</h2>
      <p>
        Shipdeck is provided free and as it is. We work to keep it available and your data safe, including daily backups, but we can&apos;t promise it will always be available or
        free of errors. Keep your own exports of anything important.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        As far as the law allows, we aren&apos;t liable for indirect or consequential losses, or for lost data, profits or time, arising from your use of Shipdeck. Nothing in these
        terms limits liability that can&apos;t be limited by law.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        If we change these terms in a way that matters, we&apos;ll update the date above and tell you in the app before the change takes effect. Continuing to use Shipdeck after
        that means you accept the new terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <Contact email={email} />.
      </p>
    </LegalPage>
  );
}
