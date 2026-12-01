"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/form";
import { createClient } from "@/lib/supabase/browser";
import { reportSecurityEvent, signOut } from "@/server/actions/auth";
import styles from "./auth.module.css";

type Factor = { id: string; friendly_name?: string };

/** The second step: a 6-digit code from the member's authenticator app. */
export function VerifyForm({ next }: { next: string }) {
  const [supabase] = useState(createClient);
  const [factors, setFactors] = useState<Factor[] | null>(null);
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    supabase.auth.mfa.listFactors().then(({ data, error }) => {
      if (error) return setError(error.message);
      const verified = data.totp.filter((f) => f.status === "verified");
      setFactors(verified);
      setFactorId(verified[0]?.id ?? "");
    });
  }, [supabase]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from your authenticator app.");
    setPending(true);
    setError("");
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      setPending(false);
      setCode("");
      return setError(error.code === "mfa_verification_failed" ? "That code didn't match. Codes change every 30 seconds, so try the newest one." : error.message);
    }
    await reportSecurityEvent("two_step_verified");
    window.location.assign(next);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <h1>Two-step check</h1>
      <p className={styles.sub}>Open your authenticator app and enter the code for Shipdeck.</p>
      {factors && factors.length > 1 && (
        <Field label="Authenticator">
          <select value={factorId} onChange={(e) => setFactorId(e.target.value)}>
            {factors.map((f) => (
              <option key={f.id} value={f.id}>
                {f.friendly_name || "Authenticator app"}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Code">
        <input
          className={styles.otp}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
      </Field>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Button type="submit" variant="primary" size="lg" disabled={pending || !factorId}>
        {pending ? "Checking…" : "Continue"}
      </Button>
      <p className={styles.switch}>
        Lost your device? Contact support to remove the authenticator.{" "}
        <button type="button" className={styles.link} onClick={() => signOut()}>
          Use another account
        </button>
      </p>
    </form>
  );
}
