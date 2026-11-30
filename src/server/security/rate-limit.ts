import "server-only";
import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { serverEnv } from "../env";

export type Limit = { key: string; max: number; windowSeconds: number };

/** Counts a hit against each limit and returns the longest wait in seconds, or 0 when all are fine. */
export async function hitLimits(limits: Limit[]) {
  const secret = serverEnv().SUPABASE_SECRET_KEY;
  const admin = createAdminClient();
  const waits = await Promise.all(
    limits.map(async ({ key, max, windowSeconds }) => {
      const bucket = createHmac("sha256", secret).update(key).digest("base64url");
      const { data, error } = await admin.rpc("hit_rate_limit", { p_bucket: bucket, p_max: max, p_window_seconds: windowSeconds });
      if (error) throw new Error(`Rate limiting is unavailable: ${error.message}`);
      return data;
    }),
  );
  return Math.max(0, ...waits);
}

export function waitMessage(seconds: number) {
  return `Too many attempts. Try again in ${seconds < 90 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`}.`;
}
