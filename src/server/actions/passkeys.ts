"use server";

import { redirect } from "next/navigation";
import * as z from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { needsSecondStep } from "@/lib/two-step";
import { safeNext } from "@/server/proxy/routes";
import { requestInfo } from "@/server/request";
import { noteSignIn } from "@/server/security/devices";
import { recordEvent } from "@/server/security/events";
import { hitLimits, waitMessage } from "@/server/security/rate-limit";

type Fail = { ok: false; error: string };
type Options = { ok: true; options: unknown; challengeId: string } | Fail;
export type PasskeyRow = { id: string; name: string; createdAt: string; lastUsedAt: string | null; trusted: boolean };

const b64u = z
  .string()
  .regex(/^[A-Za-z0-9_-]*$/)
  .max(8192);
const challengeId = z.string().min(1).max(100);
const base = {
  id: b64u,
  rawId: b64u,
  type: z.literal("public-key"),
  authenticatorAttachment: z.string().max(40).nullish(),
  clientExtensionResults: z.record(z.string(), z.unknown()).default({}),
};
const registration = z.object({
  ...base,
  response: z.object({ clientDataJSON: b64u, attestationObject: b64u, transports: z.array(z.string().max(40)).max(10).optional() }).loose(),
});
const assertion = z.object({ ...base, response: z.object({ clientDataJSON: b64u, authenticatorData: b64u, signature: b64u, userHandle: b64u.nullish() }) });

const ERRORS: Record<string, string> = {
  passkey_disabled: "Passkeys aren't switched on for this site.",
  too_many_passkeys: "You've added the most passkeys allowed. Remove one first.",
  webauthn_credential_exists: "This device already has a passkey for your account.",
  webauthn_credential_not_found: "That passkey isn't linked to an account here. Sign in with your password, then add it in Settings.",
  webauthn_challenge_expired: "That took too long. Try again.",
  webauthn_challenge_not_found: "That took too long. Try again.",
  webauthn_verification_failed: "The passkey couldn't be verified. Try again.",
};
const friendly = (error: { code?: string; message: string }) => (error.code && ERRORS[error.code]) || error.message;

/** The "user verified" flag (bit 0x04 of byte 32 in the signed authenticator data) is set when Touch ID, Face ID or a PIN was used. */
const userVerified = (authenticatorData: string) => {
  const bytes = Buffer.from(authenticatorData, "base64url");
  return bytes.length > 32 && (bytes[32] & 0x04) === 0x04;
};

async function fullySignedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return { supabase, userId: null, error: "Your session ended. Sign in again." };
  if (needsSecondStep(claims)) return { supabase, userId: null, error: "Finish two-step sign-in before changing passkeys." };
  return { supabase, userId: claims.sub, error: "" };
}

export async function passkeyRegistrationOptions(): Promise<Options> {
  const { supabase, userId, error } = await fullySignedIn();
  if (!userId) return { ok: false, error };
  const wait = await hitLimits([{ key: `passkey-add:${userId}`, max: 10, windowSeconds: 3600 }]).catch(() => 0);
  if (wait) return { ok: false, error: waitMessage(wait) };
  const { data, error: e } = await supabase.auth.passkey.startRegistration();
  if (e) return { ok: false, error: friendly(e) };
  return { ok: true, options: data.options, challengeId: data.challenge_id };
}

/**
 * Saves a passkey made from a fully signed-in session and marks it trusted, so later sign-ins with it
 * and Touch ID count as the second step. Passkeys added any other way are never trusted.
 */
export async function finishPasskeyRegistration(id: string, credential: unknown): Promise<{ ok: true; name: string } | Fail> {
  const parsed = registration.safeParse(credential);
  if (!parsed.success || !challengeId.safeParse(id).success) return { ok: false, error: "The passkey response was malformed. Try again." };
  const { supabase, userId, error } = await fullySignedIn();
  if (!userId) return { ok: false, error };
  const { data, error: e } = await supabase.auth.passkey.verifyRegistration({ challengeId: id, credential: parsed.data as never });
  if (e) return { ok: false, error: friendly(e) };
  const { error: trustError } = await createAdminClient().rpc("trust_passkey", { p_user: userId, p_passkey: data.id });
  if (trustError) return { ok: false, error: "The passkey was saved but couldn't be marked as yours. Remove it and try again." };
  await recordEvent(supabase, "passkey_added");
  return { ok: true, name: data.friendly_name || "Passkey" };
}

export async function listPasskeys(): Promise<PasskeyRow[]> {
  const supabase = await createClient();
  const [{ data: keys }, { data: trusted }] = await Promise.all([supabase.auth.passkey.list(), supabase.from("trusted_passkeys").select("passkey_id")]);
  const ok = new Set((trusted ?? []).map((t) => t.passkey_id));
  return (keys ?? []).map((k) => ({ id: k.id, name: k.friendly_name || "Passkey", createdAt: k.created_at, lastUsedAt: k.last_used_at ?? null, trusted: ok.has(k.id) }));
}

export async function removePasskey(passkeyId: string): Promise<{ ok: boolean; error?: string }> {
  if (!z.uuid().safeParse(passkeyId).success) return { ok: false, error: "Unknown passkey." };
  const { supabase, userId, error } = await fullySignedIn();
  if (!userId) return { ok: false, error };
  const { error: e } = await supabase.auth.passkey.delete({ passkeyId });
  if (e) return { ok: false, error: friendly(e) };
  await recordEvent(supabase, "passkey_removed");
  return { ok: true };
}

export async function passkeySignInOptions(): Promise<Options> {
  const wait = await hitLimits([{ key: `passkey-sign-in:${(await requestInfo()).ip}`, max: 30, windowSeconds: 900 }]).catch(() => 0);
  if (wait) return { ok: false, error: waitMessage(wait) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.passkey.startAuthentication();
  if (error) return { ok: false, error: friendly(error) };
  return { ok: true, options: data.options, challengeId: data.challenge_id };
}

/**
 * Verifies the passkey, which creates the session. With a trusted passkey and a user-verified gesture,
 * the session is recorded as passkey-verified and refreshed so its token carries passkey_verified, which
 * the proxy and row level security accept in place of an authenticator code.
 */
export async function finishPasskeySignIn(id: string, credential: unknown, next?: string): Promise<Fail> {
  const parsed = assertion.safeParse(credential);
  if (!parsed.success || !challengeId.safeParse(id).success) return { ok: false, error: "The passkey response was malformed. Try again." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.passkey.verifyAuthentication({ challengeId: id, credential: parsed.data as never });
  if (error || !data.user) return { ok: false, error: error ? friendly(error) : "Passkey sign-in didn't finish." };

  const { data: first } = await supabase.auth.getClaims();
  const sessionId = first?.claims.session_id;
  if (typeof sessionId === "string" && userVerified(parsed.data.response.authenticatorData)) {
    const { data: marked } = await createAdminClient().rpc("mark_passkey_session", { p_user: data.user.id, p_session: sessionId, p_credential: parsed.data.rawId });
    if (marked) await supabase.auth.refreshSession();
  }

  await recordEvent(supabase, "passkey_signed_in");
  await noteSignIn(data.user.id, data.user.email ?? "");
  const target = safeNext(next);
  const { data: after } = await supabase.auth.getClaims();
  redirect(needsSecondStep(after?.claims) ? `/verify${target === "/" ? "" : `?next=${encodeURIComponent(target)}`}` : target);
}
