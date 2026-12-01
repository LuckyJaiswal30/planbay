import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { isOAuthProvider, OAUTH_NAME } from "@/lib/oauth";
import { createClient } from "@/lib/supabase/server";
import { authSettings } from "@/server/auth-settings";
import { safeNext } from "@/server/proxy/routes";
import { requestInfo, siteOrigin } from "@/server/request";
import { hitLimits, waitMessage } from "@/server/security/rate-limit";

const back = (message: string): never => redirect(`/login?error=${encodeURIComponent(message)}`);

/** Starts Google or GitHub sign-in. Supabase keeps the PKCE code verifier in a cookie for /auth/callback. */
export async function GET(request: NextRequest, ctx: RouteContext<"/auth/start/[provider]">) {
  const { provider } = await ctx.params;
  if (!isOAuthProvider(provider)) back("That sign-in option doesn't exist.");
  const name = OAUTH_NAME[provider as keyof typeof OAUTH_NAME];
  if ((await authSettings()).external?.[provider] !== true) back(`${name} sign-in isn't set up here.`);

  const wait = await hitLimits([{ key: `oauth:${(await requestInfo()).ip}`, max: 20, windowSeconds: 900 }]).catch(() => 0);
  if (wait) back(waitMessage(wait));

  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: provider as "google" | "github",
    options: { redirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`, queryParams: provider === "google" ? { prompt: "select_account" } : undefined },
  });
  if (error || !data.url) back(error?.message ?? `${name} sign-in couldn't start. Try again.`);
  redirect(data.url!);
}
