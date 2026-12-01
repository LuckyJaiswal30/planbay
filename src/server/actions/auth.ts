"use server";

import { redirect } from "next/navigation";
import * as z from "zod";
import { newPassword } from "@/lib/password";
import { BROWSER_EVENTS } from "@/lib/security-events";
import { needsSecondStep } from "@/lib/two-step";
import { safeNext } from "@/server/proxy/routes";
import { createClient } from "@/lib/supabase/server";
import { requestInfo, siteOrigin } from "@/server/request";
import { timesBreached } from "@/server/security/breached-password";
import { noteSignIn } from "@/server/security/devices";
import { recordEvent } from "@/server/security/events";
import { hitLimits, waitMessage, type Limit } from "@/server/security/rate-limit";

export type FormState = { error?: string; message?: string; values?: Record<string, string> };

const email = z.email("Enter a valid email address.").transform((v) => v.toLowerCase());
const text = (form: FormData, name: string) => String(form.get(name) ?? "");
const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Check the form and try again.";

async function throttle(limits: (ip: string) => Limit[]) {
  try {
    const wait = await hitLimits(limits((await requestInfo()).ip));
    return wait > 0 ? waitMessage(wait) : null;
  } catch (e) {
    console.error(e);
    return "Sign-in protection isn't set up on the server. Check SUPABASE_SECRET_KEY.";
  }
}

async function breached(password: string) {
  const count = await timesBreached(password);
  return count ? `This password has appeared in ${count.toLocaleString("en")} known data breaches. Choose another one.` : null;
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) }).safeParse({ email: values.email, password: text(form, "password") });
  if (!parsed.success) return { error: firstIssue(parsed.error), values };

  const limited = await throttle((ip) => [
    { key: `sign-in:${ip}`, max: 30, windowSeconds: 900 },
    { key: `sign-in:${ip}:${parsed.data.email}`, max: 6, windowSeconds: 900 },
  ]);
  if (limited) return { error: limited, values };

  const supabase = await createClient();
  const { data: session, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "Confirm your email first. The link is in your inbox.", values };
    return { error: error.code === "invalid_credentials" ? "That email and password don't match an account." : error.message, values };
  }

  await recordEvent(supabase, "signed_in");
  await noteSignIn(session.user.id, parsed.data.email);
  const next = safeNext(text(form, "next"));
  const { data } = await supabase.auth.getClaims();
  redirect(needsSecondStep(data?.claims) ? `/verify${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}` : next);
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const values = { name: text(form, "name"), email: text(form, "email") };
  const parsed = z
    .object({ name: z.string().trim().min(1, "Enter your name.").max(120), email, password: newPassword })
    .refine((v) => !v.password.toLowerCase().includes(v.email.split("@")[0]), { message: "Keep your email name out of your password." })
    .safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) return { error: firstIssue(parsed.error), values };

  const limited = await throttle((ip) => [{ key: `sign-up:${ip}`, max: 5, windowSeconds: 3600 }]);
  if (limited) return { error: limited, values };
  const breach = await breached(parsed.data.password);
  if (breach) return { error: breach, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.name }, emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=/` },
  });
  if (error) return { error: error.message, values };
  if (!data.session) return { message: `Check ${parsed.data.email} for a link to confirm your account.`, values };

  await recordEvent(supabase, "signed_in");
  await noteSignIn(data.session.user.id, parsed.data.email);
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const parsed = email.safeParse(text(form, "email"));
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const limited = await throttle((ip) => [
    { key: `reset:${ip}`, max: 5, windowSeconds: 3600 },
    { key: `reset:${parsed.data}`, max: 3, windowSeconds: 3600 },
  ]);
  if (limited) return { error: limited };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${await siteOrigin()}/auth/confirm?next=/update-password` });
  if (error?.status === 429) return { error: "Too many emails were sent. Try again in an hour." };
  if (error) console.error(error);
  return { message: `If ${parsed.data} has an account, a reset link is on its way.` };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const inSettings = form.get("from") === "settings";
  const parsed = z
    .object({ current: inSettings ? z.string().min(1, "Enter your current password.") : z.string().optional(), password: newPassword, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "The two new passwords don't match." })
    .refine((v) => v.password !== v.current, { message: "Choose a password you haven't been using." })
    .safeParse({ current: form.get("current") ?? undefined, password: text(form, "password"), confirm: text(form, "confirm") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Your session ended. Sign in again." };

  const limited = await throttle(() => [{ key: `password:${data.claims.sub}`, max: 6, windowSeconds: 900 }]);
  if (limited) return { error: limited };
  const breach = await breached(parsed.data.password);
  if (breach) return { error: breach };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password, current_password: parsed.data.current });
  if (error) return { error: error.code === "current_password_mismatch" ? "Your current password isn't right." : error.message };

  await recordEvent(supabase, "password_changed");
  if (inSettings) return { message: "Password changed." };
  redirect("/");
}

/** Lets the browser log a security step it completed with Supabase directly, such as adding an authenticator. */
export async function reportSecurityEvent(kind: (typeof BROWSER_EVENTS)[number]) {
  if (!(BROWSER_EVENTS as readonly string[]).includes(kind)) return;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) await recordEvent(supabase, kind);
}

export async function signOut(scope: "local" | "global" = "local", reason?: "idle") {
  const supabase = await createClient();
  if (scope === "global") await recordEvent(supabase, "signed_out_everywhere");
  if (reason === "idle") await recordEvent(supabase, "locked_idle");
  await supabase.auth.signOut({ scope });
  redirect(reason === "idle" ? "/login?notice=idle" : "/login");
}
