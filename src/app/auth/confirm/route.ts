import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/server/proxy/routes";
import { recordEvent } from "@/server/security/events";

const fail = (reason: string) => redirect(`/auth/error?reason=${encodeURIComponent(reason)}`);

/** Where email links land: confirming an account, resetting a password or changing an email address. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  const next = safeNext(params.get("next"));

  const supabase = await createClient();
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) fail(error.message);
    await recordEvent(supabase, "signed_in");
    redirect(next);
  }
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) fail(error.message);
    await recordEvent(supabase, "signed_in");
    redirect(next);
  }
  fail("The link is missing its token. Ask for a new one.");
}
