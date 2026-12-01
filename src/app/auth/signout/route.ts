import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Ends a session that started before two-step sign-in was turned on, so the member signs in again with it. */
export async function GET() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?notice=reauth");
}
