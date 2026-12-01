import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/** Private buckets where each account keeps a folder named after its user id. */
export const USER_BUCKETS = ["files", "backups"] as const;

/** Removes everything in an account's folders. Buckets that don't exist yet are skipped. */
export async function purgeUserStorage(client: SupabaseClient<Database>, userId: string) {
  for (const bucket of USER_BUCKETS) {
    for (;;) {
      const { data, error } = await client.storage.from(bucket).list(userId, { limit: 1000 });
      if (error) {
        if (/not found/i.test(error.message)) break;
        throw new Error(error.message);
      }
      if (!data.length) break;
      const { error: removeError } = await client.storage.from(bucket).remove(data.map((o) => `${userId}/${o.name}`));
      if (removeError) throw new Error(removeError.message);
      if (data.length < 1000) break;
    }
  }
}
