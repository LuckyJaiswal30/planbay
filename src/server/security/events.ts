import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { SecurityEvent } from "@/lib/security-events";
import { requestInfo } from "../request";

/** Adds a line to the account's security log, with the IP and browser it came from. */
export async function recordEvent(supabase: SupabaseClient<Database>, kind: SecurityEvent) {
  const { ip, userAgent } = await requestInfo();
  await supabase.from("security_events").insert({ kind, ip, user_agent: userAgent });
}
