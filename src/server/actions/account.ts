"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { needsSecondStep } from "@/lib/two-step";
import { COLLECTIONS } from "@/lib/workspace/types";
import { getSession } from "@/server/session";
import { purgeUserStorage } from "@/server/storage";
import { hitLimits } from "@/server/security/rate-limit";

export type AccountResult = { ok: true } | { ok: false; error: string; reauth?: boolean };

/** How recently someone must have signed in before they can delete their account. */
const RECENT_SIGN_IN_SECONDS = 15 * 60;

/** Deletes every row and file the member owns. The account itself stays. */
export async function eraseWorkspace(): Promise<AccountResult> {
  const { supabase, claims } = await getSession();
  if (!claims) return { ok: false, error: "You are signed out." };
  try {
    await purgeUserStorage(supabase, claims.sub);
    for (const name of COLLECTIONS.toReversed()) {
      const { error } = await supabase.from(name).delete().eq("user_id", claims.sub);
      if (error) return { ok: false, error: error.message };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Deleting failed." };
  }
  return { ok: true };
}

/**
 * Deletes the account for good: files, backups, every row (through ON DELETE CASCADE) and the sign-in
 * itself. It asks for the email typed out and a sign-in within the last 15 minutes, so a session left
 * open on a shared computer can't be used to do it.
 */
export async function deleteAccount(confirmEmail: string): Promise<AccountResult> {
  const { supabase, claims } = await getSession();
  if (!claims) return { ok: false, error: "You are signed out." };
  // The admin client below skips row level security, so the two-step check those policies enforce is repeated here.
  if (needsSecondStep(claims)) return { ok: false, error: "Finish two-step sign-in before deleting your account.", reauth: true };
  const email = typeof claims.email === "string" ? claims.email : "";
  if (!email || confirmEmail.trim().toLowerCase() !== email.toLowerCase()) return { ok: false, error: "Type your email address exactly to confirm." };

  const signedInAt = Math.max(0, ...(claims.amr ?? []).map((m) => (typeof m === "string" ? 0 : m.timestamp)));
  if (Date.now() / 1000 - signedInAt > RECENT_SIGN_IN_SECONDS) return { ok: false, error: "For your safety, sign in again before deleting your account.", reauth: true };

  if ((await hitLimits([{ key: `delete-account:${claims.sub}`, max: 5, windowSeconds: 3600 }])) > 0) return { ok: false, error: "Too many attempts. Try again later." };

  try {
    const admin = createAdminClient();
    await purgeUserStorage(admin, claims.sub);
    const { error } = await admin.auth.admin.deleteUser(claims.sub);
    if (error) return { ok: false, error: error.message };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Deleting failed." };
  }

  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?notice=deleted");
}

/** Signs out so the member can sign in again, then come back to Settings. */
export async function signInAgain() {
  const { supabase } = await getSession();
  await supabase.auth.signOut({ scope: "local" });
  redirect(`/login?next=${encodeURIComponent("/settings?tab=data")}`);
}
