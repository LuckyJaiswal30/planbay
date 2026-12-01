"use client";

import { useEffect, useState } from "react";
import { Tag } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { FormMessage } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { MiniList, Note } from "@/components/ui/layout";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo } from "@/lib/dates";
import { createPasskey, passkeyErrorText, passkeysSupported } from "@/lib/passkey-browser";
import { finishPasskeyRegistration, listPasskeys, passkeyRegistrationOptions, removePasskey, type PasskeyRow } from "@/server/actions/passkeys";
import styles from "./settings.module.css";

export function PasskeysCard() {
  const { notify } = useWorkspace();
  const { open } = usePanels();
  const [keys, setKeys] = useState<PasskeyRow[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [supported] = useState(passkeysSupported);

  useEffect(() => {
    let live = true;
    listPasskeys().then((list) => live && setKeys(list));
    return () => {
      live = false;
    };
  }, []);

  const add = async () => {
    setBusy(true);
    setError("");
    try {
      const start = await passkeyRegistrationOptions();
      if (!start.ok) return setError(start.error);
      const result = await finishPasskeyRegistration(start.challengeId, await createPasskey(start.options));
      if (!result.ok) return setError(result.error);
      setKeys(await listPasskeys());
      notify(`${result.name} added. You can sign in with it now.`);
    } catch (e) {
      setError(passkeyErrorText(e, true));
    } finally {
      setBusy(false);
    }
  };

  const remove = (key: PasskeyRow) =>
    open({
      type: "confirm",
      title: `Remove ${key.name}?`,
      body: "You won't be able to sign in with it anymore. Your password and other passkeys keep working.",
      confirm: "Remove",
      danger: true,
      run: async () => {
        const result = await removePasskey(key.id);
        if (!result.ok) return notify(`Couldn't remove it: ${result.error}`, { tone: "error" });
        setKeys(await listPasskeys());
        notify("Passkey removed");
      },
    });

  return (
    <Card>
      <CardHeader title="Passkeys" sub="Sign in with Touch ID, Face ID, Windows Hello or your phone. A passkey added here also counts as the two-step check." />
      {keys === null ? (
        <Note>Loading…</Note>
      ) : (
        <MiniList
          empty="No passkeys yet."
          items={keys.map((k) => ({
            id: k.id,
            start: <Icon name="fingerprint" size={16} />,
            title: `${k.name}, ${k.lastUsedAt ? `used ${timeAgo(k.lastUsedAt)}` : `added ${timeAgo(k.createdAt)}`}`,
            end: k.trusted ? <Tag tone="ok">Trusted</Tag> : <Tag>Needs code</Tag>,
            onClick: () => remove(k),
          }))}
        />
      )}
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <div className={styles.actions}>
        {supported ? (
          <Button icon="plus" disabled={busy} onClick={add}>
            {busy ? "Waiting for your device…" : "Add a passkey"}
          </Button>
        ) : (
          <Note>This browser can&apos;t create passkeys.</Note>
        )}
      </div>
    </Card>
  );
}
