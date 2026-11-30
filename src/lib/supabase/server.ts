import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { serverEnv } from "@/server/env";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** Supabase as the signed-in user, for Server Components, Server Actions and Route Handlers. */
export async function createClient() {
  const store = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components can't set cookies. The proxy refreshes the session on the next request.
        }
      },
    },
  });
}

/** Supabase with the secret key, which skips row level security. Only for jobs that act across accounts. */
export function createAdminClient() {
  return createPlainClient<Database>(SUPABASE_URL, serverEnv().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
