"use server";

import { randomBytes } from "node:crypto";
import { siteOrigin } from "@/server/request";
import { getSession } from "@/server/session";

export type GithubStatus = { connected: false } | { connected: true; url: string; lastEvent: string | null; lastDeliveryAt: string | null };

export async function githubStatus(): Promise<GithubStatus> {
  const { supabase, claims } = await getSession();
  if (!claims) return { connected: false };
  const { data } = await supabase.from("github_hooks").select("id, last_event, last_delivery_at").maybeSingle();
  if (!data) return { connected: false };
  return { connected: true, url: `${await siteOrigin()}/api/github/${data.id}`, lastEvent: data.last_event, lastDeliveryAt: data.last_delivery_at };
}

/** Creates the account's webhook with a fresh secret, replacing any old one. The secret is only ever shown now. */
export async function connectGithub(): Promise<{ ok: true; url: string; secret: string } | { ok: false; error: string }> {
  const { supabase, claims } = await getSession();
  if (!claims) return { ok: false, error: "You are signed out." };
  await supabase.from("github_hooks").delete().eq("user_id", claims.sub);
  const secret = randomBytes(32).toString("hex");
  const { data, error } = await supabase.from("github_hooks").insert({ secret }).select("id").single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, url: `${await siteOrigin()}/api/github/${data.id}`, secret };
}

export async function disconnectGithub() {
  const { supabase, claims } = await getSession();
  if (!claims) return { ok: false };
  const { error } = await supabase.from("github_hooks").delete().eq("user_id", claims.sub);
  return { ok: !error };
}
