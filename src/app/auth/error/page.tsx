import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import styles from "@/features/auth/auth.module.css";

export const metadata: Metadata = { title: "That link didn't work" };

export default async function AuthErrorPage({ searchParams }: PageProps<"/auth/error">) {
  const { reason } = await searchParams;
  return (
    <main className={styles.main}>
      <div className={styles.form}>
        <h1>That link didn&apos;t work</h1>
        <p className={styles.sub}>{typeof reason === "string" ? reason.slice(0, 200) : "It has expired or was already used."}</p>
        <Link className={buttonClass({ variant: "primary", size: "lg" })} href="/login">
          Back to sign in
        </Link>
      </div>
    </main>
  );
}
