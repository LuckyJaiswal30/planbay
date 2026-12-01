"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/form";
import { cx } from "@/lib/cx";
import type { OAuthProvider } from "@/lib/oauth";
import { MIN_PASSWORD, passwordStrength } from "@/lib/password";
import { requestReset, signIn, signUp, updatePassword, type FormState } from "@/server/actions/auth";
import styles from "./auth.module.css";
import { PasskeyButton } from "./passkey-button";
import { ProviderButtons } from "./provider-buttons";

function Status({ state }: { state: FormState }) {
  if (state.error) return <FormMessage tone="error">{state.error}</FormMessage>;
  if (state.message) return <FormMessage tone="success">{state.message}</FormMessage>;
  return null;
}

/** Replaces a form once its email has been sent, so it can't be sent twice by accident. */
function Sent({ message }: { message: string }) {
  return (
    <div className={styles.form} role="status">
      <h1>Check your inbox</h1>
      <p className={styles.sub}>{message} The link works for an hour. If it hasn&apos;t arrived in a few minutes, look in your spam folder.</p>
      <Link href="/login" className={buttonClass({ size: "lg" })}>
        Back to sign in
      </Link>
    </div>
  );
}

function NewPasswordInput({ name = "password", label = "Password", autoFocus }: { name?: string; label?: string; autoFocus?: boolean }) {
  const [value, setValue] = useState("");
  const { score, label: strength } = passwordStrength(value);
  return (
    <Field
      label={label}
      hint={
        <span className={styles.strength}>
          <span className={styles.bars} aria-hidden="true">
            {[1, 2, 3, 4].map((i) => (
              <i key={i} data-on={i <= score || undefined} />
            ))}
          </span>
          {strength}. Checked against known breaches when you save.
        </span>
      }
    >
      <input
        name={name}
        type="password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD}
        maxLength={72}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </Field>
  );
}

const NOTICES = {
  reauth: "Two-step sign-in was turned on for this account. Sign in again to continue.",
  idle: "You were signed out after a quiet stretch. Sign in to pick up where you left off.",
  deleted: "Your account and everything in it has been deleted.",
};
export type Notice = keyof typeof NOTICES;

type Methods = { providers?: OAuthProvider[]; passkeys?: boolean };

export function SignInForm({ next, notice, error, providers = [], passkeys }: { next?: string; notice?: Notice; error?: string } & Methods) {
  const [state, action, pending] = useActionState(signIn, {});
  const [passkeyError, setPasskeyError] = useState(error ?? "");
  return (
    <form action={action} className={styles.form}>
      <h1>Welcome back</h1>
      <p className={styles.sub}>Sign in to your workspace.</p>
      {notice && !state.error && <FormMessage tone="success">{NOTICES[notice]}</FormMessage>}
      {passkeyError && !state.error && <FormMessage tone="error">{passkeyError}</FormMessage>}
      {(passkeys || providers.length > 0) && (
        <>
          {passkeys && <PasskeyButton next={next} onError={setPasskeyError} />}
          <ProviderButtons providers={providers} verb="Continue with" next={next} />
          <p className={styles.or}>or use your email</p>
        </>
      )}
      <input type="hidden" name="next" value={next ?? "/"} />
      <Field label="Email">
        <input name="email" type="email" autoComplete={passkeys ? "username webauthn" : "email"} required autoFocus defaultValue={state.values?.email} />
      </Field>
      <Field
        label="Password"
        hint={
          <Link href="/forgot-password" className={styles.link}>
            Forgot your password?
          </Link>
        }
      >
        <input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Status state={state} />
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className={styles.switch}>
        New here? <Link href="/signup">Create a free account</Link>
      </p>
    </form>
  );
}

export function SignUpForm({ providers = [] }: Methods) {
  const [state, action, pending] = useActionState(signUp, {});
  if (state.message) return <Sent message={state.message} />;
  return (
    <form action={action} className={styles.form}>
      <h1>Create your workspace</h1>
      <p className={styles.sub}>Free, private to you, and ready in a minute.</p>
      {providers.length > 0 && (
        <>
          <ProviderButtons providers={providers} verb="Sign up with" />
          <p className={styles.or}>or use your email</p>
        </>
      )}
      <Field label="Your name">
        <input name="name" autoComplete="name" required maxLength={120} autoFocus defaultValue={state.values?.name} />
      </Field>
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      </Field>
      <NewPasswordInput />
      <Status state={state} />
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? "Creating…" : "Create account"}
      </Button>
      <p className={styles.switch}>
        By creating an account you agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.
      </p>
      <p className={styles.switch}>
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestReset, {});
  if (state.message) return <Sent message={state.message} />;
  return (
    <form action={action} className={styles.form}>
      <h1>Reset your password</h1>
      <p className={styles.sub}>We&apos;ll email you a link to choose a new one.</p>
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required autoFocus />
      </Field>
      <Status state={state} />
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
      <p className={styles.switch}>
        Remembered it? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}

/** Choosing a new password after a reset link, or from Settings, where the current password is required. */
export function NewPasswordForm({ inSettings }: { inSettings?: boolean }) {
  const [state, action, pending] = useActionState(updatePassword, {});
  return (
    <form action={action} className={cx(styles.form, inSettings && styles.settingsForm)}>
      {inSettings ? (
        <>
          <input type="hidden" name="from" value="settings" />
          <Field label="Current password">
            <input name="current" type="password" autoComplete="current-password" required />
          </Field>
        </>
      ) : (
        <>
          <h1>Choose a new password</h1>
          <p className={styles.sub}>You&apos;ll stay signed in afterwards.</p>
        </>
      )}
      <NewPasswordInput label="New password" autoFocus={!inSettings} />
      <Field label="Repeat the new password">
        <input name="confirm" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} maxLength={72} />
      </Field>
      <Status state={state} />
      <Button type="submit" variant="primary" size={inSettings ? undefined : "lg"} disabled={pending}>
        {pending ? "Saving…" : "Save password"}
      </Button>
    </form>
  );
}
