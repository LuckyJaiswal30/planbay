"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { autofillAvailable, getPasskey, passkeyErrorText, passkeysSupported } from "@/lib/passkey-browser";
import { finishPasskeySignIn, passkeySignInOptions } from "@/server/actions/passkeys";

/**
 * "Sign in with a passkey", plus passkey autofill: when the browser supports it, choosing a passkey from
 * the email field's suggestions signs in without a click.
 */
export function PasskeyButton({ next, onError }: { next?: string; onError: (message: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(false);
  const autofill = useRef<AbortController | null>(null);

  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    autofill.current = controller;
    (async () => {
      setSupported(passkeysSupported());
      if (!(await autofillAvailable())) return;
      const start = await passkeySignInOptions();
      if (!start.ok || !live) return;
      try {
        const credential = await getPasskey(start.options, "conditional", controller.signal);
        setBusy(true);
        const result = await finishPasskeySignIn(start.challengeId, credential, next);
        if (live && result?.error) onError(result.error);
      } catch {}
      if (live) setBusy(false);
    })();
    return () => {
      live = false;
      controller.abort();
    };
  }, [next, onError]);

  const signIn = async () => {
    autofill.current?.abort();
    setBusy(true);
    onError("");
    try {
      const start = await passkeySignInOptions();
      if (!start.ok) return onError(start.error);
      const result = await finishPasskeySignIn(start.challengeId, await getPasskey(start.options), next);
      if (result?.error) onError(result.error);
    } catch (e) {
      onError(passkeyErrorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!supported) return null;
  return (
    <Button size="lg" icon="fingerprint" onClick={signIn} disabled={busy}>
      {busy ? "Checking your passkey…" : "Sign in with a passkey"}
    </Button>
  );
}
