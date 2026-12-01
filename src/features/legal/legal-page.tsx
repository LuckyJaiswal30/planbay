import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClass } from "@/components/ui/button";
import styles from "./legal.module.css";

export const LEGAL_UPDATED = "1 December 2026";

/** The frame for the privacy policy and terms: plain reading layout, links between them and back home. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link href="/" className={styles.brand}>
          <BrandMark size={20} />
          Shipdeck
        </Link>
        <Link href="/signup" className={buttonClass({ variant: "primary", size: "sm" })}>
          Get started
        </Link>
      </header>
      <article className={styles.doc}>
        <h1>{title}</h1>
        <p className={styles.updated}>Last updated {LEGAL_UPDATED}</p>
        {children}
      </article>
      <footer className={styles.foot}>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/">Home</Link>
      </footer>
    </div>
  );
}

export const Contact = ({ email }: { email?: string }) => (email ? <a href={`mailto:${email}`}>{email}</a> : <>the contact address on our website</>);
