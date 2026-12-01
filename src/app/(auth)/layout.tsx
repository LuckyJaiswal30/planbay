import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { AuthArt } from "@/features/auth/auth-art";
import styles from "@/features/auth/auth.module.css";

export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.shell} data-auth>
      <aside className={styles.aside}>
        <Link href="/" className={styles.brand} aria-label="Shipdeck home">
          <span className={styles.mark}>
            <BrandMark size={20} />
          </span>
          Shipdeck
        </Link>
        <AuthArt />
        <div className={styles.say}>
          <h2>Pick up where you left off.</h2>
          <p>Your plan for the week, your tasks and the next step on each one are waiting. Every account is a private workspace.</p>
        </div>
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
