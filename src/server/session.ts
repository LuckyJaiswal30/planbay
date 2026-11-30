import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** The verified session for this request, read once and shared by everything that renders it. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, claims: data?.claims ?? null };
});

/** For pages and actions that need a signed-in member. Guests are sent to sign in. */
export async function requireMember() {
  const { supabase, claims } = await getSession();
  if (!claims) redirect("/login");
  return { supabase, userId: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
}
