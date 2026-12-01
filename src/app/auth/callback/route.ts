import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { needsSecondStep } from "@/lib/two-step";
import { safeNext } from "@/server/proxy/routes";
import { noteSignIn as noteDevice } from "@/server/security/devices";
import { recordEvent } from "@/server/security/events";

const back = (message: string): never => redirect(`/login?error=${encodeURIComponent(message.slice(0, 200))}`);

/**
 * Finishes Google or GitHub sign-in by swapping the one-time code for a session, logs it, and sends
 * accounts with two-step sign-in to /verify first. Provider errors and paused sign-ups land on /login.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNext(params.get("next"));
  const failed = params.get("error_description") ?? params.get("error");
  if (failed) back(failed);

  const code = params.get("code");
  if (!code) back("The sign-in provider didn't send a code. Try again.");

  const supabase = await createClient();
  const { data: session, error } = await supabase.auth.exchangeCodeForSession(code!);
  if (error) back("Sign-in didn't finish. Start again from this browser, without switching browsers halfway.");

  await recordEvent(supabase, "signed_in");
  if (session.user) await noteDevice(session.user.id, session.user.email ?? "");
  const { data } = await supabase.auth.getClaims();
  redirect(needsSecondStep(data?.claims) ? `/verify${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}` : next);
}
