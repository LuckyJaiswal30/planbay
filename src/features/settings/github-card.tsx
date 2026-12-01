"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Meta, Note } from "@/components/ui/layout";
import { usePanels } from "@/features/panels/panels";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo } from "@/lib/dates";
import { connectGithub, disconnectGithub, githubStatus, type GithubStatus } from "@/server/actions/github";
import styles from "./settings.module.css";

export function GithubCard() {
  const { notify } = useWorkspace();
  const { open } = usePanels();
  const [status, setStatus] = useState<GithubStatus | null>(null);
  const [fresh, setFresh] = useState<{ url: string; secret: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    githubStatus().then(setStatus, () => setStatus({ connected: false }));
  }, []);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${what} copied`);
    } catch {
      notify(`Copy didn't work. Select the ${what.toLowerCase()} and copy it by hand.`, { tone: "error" });
    }
  };

  const connect = () =>
    start(async () => {
      const result = await connectGithub();
      if (!result.ok) return notify(result.error, { tone: "error" });
      setFresh({ url: result.url, secret: result.secret });
      setStatus(await githubStatus());
    });

  const disconnect = () =>
    open({
      type: "confirm",
      title: "Disconnect GitHub?",
      body: "Deliveries will be refused from now on. Remove the webhook from your repository settings too.",
      confirm: "Disconnect",
      danger: true,
      run: () =>
        start(async () => {
          await disconnectGithub();
          setFresh(null);
          setStatus({ connected: false });
          notify("GitHub disconnected");
        }),
    });

  const field = (value: string, what: string) => (
    <span className={styles.copyField}>
      <code>{value}</code>
      <Button size="sm" icon="copy" onClick={() => copy(value, what)}>
        Copy
      </Button>
    </span>
  );

  return (
    <Card aria-labelledby="github-title">
      <CardHeader id="github-title" title="GitHub" sub="Tasks move on their own when commits and pull requests mention their key, like API-12" />
      <Note>
        A commit that mentions the key moves the task to In progress. A pull request mentioning it in the title, description or branch moves it to Review. Merging it, or a commit
        on the default branch that says &quot;fixes API-12&quot;, marks it Done. Tasks only ever move forward.
      </Note>
      {fresh ? (
        <div className={`${styles.form} ${styles.setup}`}>
          <Note>
            In your repository, open <b>Settings → Webhooks → Add webhook</b> and fill it in like this. The secret is shown only now.
          </Note>
          <Meta
            items={[
              ["Payload URL", field(fresh.url, "Payload URL")],
              ["Content type", "application/json"],
              ["Secret", field(fresh.secret, "Secret")],
              ["Events", "Pushes and Pull requests"],
            ]}
          />
          <Note>GitHub has to reach this address, so it works once Shipdeck is deployed, not on localhost. Use the same secret for every repository you add.</Note>
          <div className={styles.actions}>
            <Button variant="primary" onClick={() => setFresh(null)}>
              I&apos;ve added it
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.row}>
          <span>
            {status === null ? "Checking…" : status.connected ? "Connected" : "Not connected"}
            <small>
              {status?.connected
                ? status.lastDeliveryAt
                  ? `${status.lastEvent ?? "Last delivery"}, ${timeAgo(status.lastDeliveryAt)}`
                  : "Waiting for GitHub's first delivery"
                : "Creates a private webhook address and secret for your repositories."}
            </small>
          </span>
          <span className={styles.actions}>
            {status?.connected && (
              <Button variant="ghost" disabled={pending} onClick={disconnect}>
                Disconnect
              </Button>
            )}
            <Button variant={status?.connected ? undefined : "primary"} icon="repo" disabled={pending || status === null} onClick={connect}>
              {status?.connected ? "New secret" : "Connect GitHub"}
            </Button>
          </span>
        </div>
      )}
    </Card>
  );
}
