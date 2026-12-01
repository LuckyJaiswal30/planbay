"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Note } from "@/components/ui/layout";
import { pillSelectClass } from "@/components/ui/form";
import { NewPasswordForm } from "@/features/auth/forms";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo } from "@/lib/dates";
import { browserName, SECURITY_EVENTS, type SecurityEvent } from "@/lib/security-events";
import { createClient } from "@/lib/supabase/browser";
import { signOut } from "@/server/actions/auth";
import styles from "./settings.module.css";
import { PasskeysCard } from "./passkeys-card";
import { TwoStepCard } from "./two-step-card";
import { VaultCard } from "./vault-card";

type LoggedEvent = { id: string; kind: string; ip: string | null; user_agent: string | null; created_at: string };

export function SecurityTab() {
  return (
    <>
      <TwoStepCard />
      <PasskeysCard />
      <VaultCard />
      <SessionsCard />
      <Card>
        <CardHeader title="Password" sub="You'll need your current password. New ones are checked against known breaches." />
        <NewPasswordForm inSettings />
      </Card>
      <ActivityCard />
    </>
  );
}

const IDLE = [0, 15, 30, 60, 240] as const;

function SessionsCard() {
  const { ws, update } = useWorkspace();
  const [pending, start] = useTransition();
  return (
    <Card>
      <CardHeader title="Sessions" />
      <div className={styles.row}>
        <span>
          Sign out when idle
          <small>Signs this browser out after no clicks or typing for this long.</small>
        </span>
        <select
          className={pillSelectClass}
          aria-label="Sign out when idle"
          value={ws.profile.idle_lock_min}
          onChange={(e) => update((d) => void (d.profile.idle_lock_min = Number(e.target.value) as (typeof IDLE)[number]))}
        >
          {IDLE.map((m) => (
            <option key={m} value={m}>
              {m === 0 ? "Never" : m < 60 ? `${m} minutes` : `${m / 60} ${m === 60 ? "hour" : "hours"}`}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.row}>
        <span>
          Sign out on this device
          <small>Other devices stay signed in.</small>
        </span>
        <Button icon="logout" disabled={pending} onClick={() => start(() => signOut())}>
          Sign out
        </Button>
      </div>
      <div className={styles.row}>
        <span>
          Sign out everywhere
          <small>Ends every session on every device, including this one.</small>
        </span>
        <Button variant="danger" disabled={pending} onClick={() => start(() => signOut("global"))}>
          Sign out everywhere
        </Button>
      </div>
    </Card>
  );
}

function ActivityCard() {
  const [events, setEvents] = useState<LoggedEvent[] | null>(null);

  useEffect(() => {
    let live = true;
    createClient()
      .from("security_events")
      .select("id, kind, ip, user_agent, created_at")
      .order("created_at", { ascending: false })
      .limit(15)
      .then(({ data }) => live && setEvents(data ?? []));
    return () => {
      live = false;
    };
  }, []);

  return (
    <Card>
      <CardHeader title="Recent security activity" sub="Sign-ins and changes to how your account is protected." />
      {events === null ? (
        <Note>Loading…</Note>
      ) : events.length === 0 ? (
        <Note>Nothing recorded yet.</Note>
      ) : (
        <ul className={styles.events}>
          {events.map((e) => (
            <li key={e.id}>
              <b>{SECURITY_EVENTS[e.kind as SecurityEvent] ?? e.kind}</b>
              <span>{browserName(e.user_agent)}</span>
              <code>{e.ip}</code>
              <time dateTime={e.created_at}>{timeAgo(e.created_at)}</time>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
