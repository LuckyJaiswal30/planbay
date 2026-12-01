"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormMessage } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { MiniList, Note } from "@/components/ui/layout";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo } from "@/lib/dates";
import { createClient } from "@/lib/supabase/browser";
import { reportSecurityEvent } from "@/server/actions/auth";
import styles from "./settings.module.css";

type Factor = { id: string; friendly_name?: string; created_at: string };
type Enrolling = { id: string; qr: string; secret: string };

/** Supabase returns the QR code as an SVG data URL that isn't always encoded, so it's encoded here before use in <img>. */
const qrSource = (dataUrl: string) => {
  const comma = dataUrl.indexOf(",");
  return dataUrl.slice(0, comma).endsWith(";base64") ? dataUrl : `data:image/svg+xml,${encodeURIComponent(dataUrl.slice(comma + 1))}`;
};

export function TwoStepCard() {
  const { notify } = useWorkspace();
  const { open } = usePanels();
  const [supabase] = useState(createClient);
  const [factors, setFactors] = useState<Factor[] | null>(null);
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) return setError(error.message);
    setFactors(data.totp.filter((f) => f.status === "verified"));
  };

  useEffect(() => {
    let live = true;
    supabase.auth.mfa.listFactors().then(({ data }) => live && setFactors(data?.totp.filter((f) => f.status === "verified") ?? []));
    return () => {
      live = false;
    };
  }, [supabase]);

  const start = async () => {
    setBusy(true);
    setError("");
    const { data: existing } = await supabase.auth.mfa.listFactors();
    await Promise.all((existing?.all ?? []).filter((f) => f.status === "unverified").map((f) => supabase.auth.mfa.unenroll({ factorId: f.id })));
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: name.trim() || `Authenticator ${(factors?.length ?? 0) + 1}`, issuer: "Shipdeck" });
    setBusy(false);
    if (error) return setError(error.message);
    setEnrolling({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  };

  const confirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!enrolling) return;
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code your app shows.");
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrolling.id, code });
    setBusy(false);
    if (error) return setError(error.code === "mfa_verification_failed" ? "That code didn't match. Try the newest one." : error.message);
    await reportSecurityEvent("two_step_added");
    setEnrolling(null);
    setCode("");
    setName("");
    await load();
    notify("Two-step sign-in is on.");
  };

  const cancel = async () => {
    if (enrolling) await supabase.auth.mfa.unenroll({ factorId: enrolling.id });
    setEnrolling(null);
    setCode("");
    setError("");
  };

  const remove = (factor: Factor) =>
    open({
      type: "confirm",
      title: `Remove ${factor.friendly_name || "this authenticator"}?`,
      body:
        factors?.length === 1
          ? "This is your only authenticator, so two-step sign-in turns off and a password alone will open your workspace again."
          : "Codes from this app stop working. Your other authenticators keep working.",
      confirm: "Remove",
      danger: true,
      run: async () => {
        const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
        if (error) return notify(`Couldn't remove it: ${error.message}`, { tone: "error" });
        await supabase.auth.refreshSession();
        await reportSecurityEvent("two_step_removed");
        await load();
        notify("Authenticator removed");
      },
    });

  const on = Boolean(factors?.length);

  return (
    <Card>
      <CardHeader
        title="Two-step sign-in"
        sub={on ? "On. Signing in asks for a code from your authenticator app." : "Off. Add an authenticator app so a stolen password isn't enough."}
      >
        <span className={styles.status} data-on={on || undefined}>
          {on ? "On" : "Off"}
        </span>
      </CardHeader>
      {factors && factors.length > 0 && (
        <MiniList
          empty=""
          items={factors.map((f) => ({
            id: f.id,
            start: <Icon name="lock" size={16} />,
            title: `${f.friendly_name || "Authenticator app"}, added ${timeAgo(f.created_at)}`,
            end: "Remove",
            onClick: () => remove(f),
          }))}
        />
      )}
      {enrolling ? (
        <form className={styles.form} onSubmit={confirm}>
          <Note>Scan this with an authenticator app such as 1Password, Google Authenticator or Authy, then enter the code it shows.</Note>
          {/* eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise */}
          <img src={qrSource(enrolling.qr)} alt="QR code for your authenticator app" width={180} height={180} />
          <Note>
            Can&apos;t scan? Enter this key instead: <code>{enrolling.secret}</code>
          </Note>
          <Field label="Code from the app">
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus />
          </Field>
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <div className={styles.actions}>
            <Button onClick={cancel}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={busy}>
              Turn on
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.form}>
          <Field label="Name this authenticator" hint="So you can tell them apart later.">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Phone" maxLength={40} />
          </Field>
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <div className={styles.actions}>
            <Button icon="plus" disabled={busy} onClick={start}>
              {on ? "Add another authenticator" : "Set up an authenticator app"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
