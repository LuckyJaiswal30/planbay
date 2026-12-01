"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Meter } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormMessage } from "@/components/ui/form";
import { Note } from "@/components/ui/layout";
import { vault, useVaultKey } from "@/features/library/vault-key";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { formatBytes } from "@/lib/download";
import { createVault, MIN_PASSPHRASE, unlockVault } from "@/lib/vault";
import { reportSecurityEvent } from "@/server/actions/auth";
import { storageUsage } from "@/server/actions/files";
import styles from "./settings.module.css";

/** Optional end-to-end encryption for uploads. The passphrase and key never leave the browser. */
export function VaultCard() {
  const { ws, update, notify } = useWorkspace();
  const { open } = usePanels();
  const key = useVaultKey();
  const [passphrase, setPassphrase] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null);
  const { vault_salt: salt, vault_check: check } = ws.profile;
  const sealedFiles = ws.files.filter((f) => f.encrypted).length;

  useEffect(() => {
    let live = true;
    storageUsage().then((u) => live && setUsage(u));
    return () => {
      live = false;
    };
  }, [ws.files.length]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (passphrase.length < MIN_PASSPHRASE) return setError(`Use at least ${MIN_PASSPHRASE} characters.`);
    if (passphrase !== repeat) return setError("The two passphrases don't match.");
    setBusy(true);
    const made = await createVault(passphrase);
    update((d) => {
      d.profile.vault_salt = made.salt;
      d.profile.vault_check = made.check;
    });
    vault.set(made.key);
    await reportSecurityEvent("vault_created");
    setBusy(false);
    setPassphrase("");
    setRepeat("");
    setError("");
    notify("Vault ready. New uploads are encrypted before they leave this browser.");
  };

  const unlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!salt || !check) return;
    setBusy(true);
    const unlocked = await unlockVault(passphrase, salt, check);
    setBusy(false);
    if (!unlocked) return setError("That passphrase doesn't open this vault.");
    vault.set(unlocked);
    setPassphrase("");
    setError("");
    notify("Vault unlocked in this tab");
  };

  const remove = () =>
    open({
      type: "confirm",
      title: "Remove the vault?",
      body: "New uploads won't be encrypted anymore. You can set up a new vault later.",
      confirm: "Remove vault",
      danger: true,
      run: async () => {
        update((d) => {
          d.profile.vault_salt = null;
          d.profile.vault_check = null;
        });
        vault.set(null);
        await reportSecurityEvent("vault_removed");
        notify("Vault removed");
      },
    });

  return (
    <Card>
      <CardHeader title="File vault and storage" sub="Encrypt files in your browser before upload. Nobody else can read them, and nobody can reset a forgotten passphrase.">
        <span className={styles.status} data-on={salt ? true : undefined}>
          {!salt ? "Off" : key ? "Unlocked" : "Locked"}
        </span>
      </CardHeader>
      {!salt ? (
        <form className={styles.form} onSubmit={create}>
          <Field label="Vault passphrase" hint={`At least ${MIN_PASSPHRASE} characters. Write it down somewhere safe.`}>
            <input type="password" autoComplete="new-password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} />
          </Field>
          <Field label="Repeat it">
            <input type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
          </Field>
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <div className={styles.actions}>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Setting up…" : "Set up the vault"}
            </Button>
          </div>
        </form>
      ) : key ? (
        <div className={styles.row}>
          <span>
            Unlocked in this tab
            <small>It locks when you close the tab or sign out.</small>
          </span>
          <span className={styles.actions}>
            <Button onClick={() => vault.set(null)}>Lock now</Button>
            <Button variant="danger" disabled={sealedFiles > 0} onClick={remove}>
              Remove vault
            </Button>
          </span>
        </div>
      ) : (
        <form className={styles.form} onSubmit={unlock}>
          <Field label="Vault passphrase">
            <input type="password" autoComplete="current-password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} />
          </Field>
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <div className={styles.actions}>
            <Button type="submit" variant="primary" disabled={busy || !passphrase}>
              {busy ? "Unlocking…" : "Unlock"}
            </Button>
          </div>
        </form>
      )}
      {salt && sealedFiles > 0 && <Note>{sealedFiles} encrypted files need this vault. Delete them before removing it.</Note>}
      <div className={styles.row}>
        <span>
          File storage
          <small>{usage ? `${formatBytes(usage.used)} of ${formatBytes(usage.quota)} used. Uploads stop at the limit.` : "Checking…"}</small>
        </span>
        {usage && <Meter value={usage.used} max={usage.quota} />}
      </div>
    </Card>
  );
}
