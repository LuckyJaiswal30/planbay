import "server-only";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

type Settings = { external?: Record<string, boolean>; passkeys_enabled?: boolean };

/**
 * The auth server's public settings, which say which sign-in methods are switched on, so buttons only
 * appear when they will work. Cached for a minute.
 */
export async function authSettings(): Promise<Settings> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY }, next: { revalidate: 60 }, signal: AbortSignal.timeout(3000) });
    return res.ok ? await res.json() : {};
  } catch {
    return {};
  }
}
