import "server-only";
import { createAdminClient } from "@/lib/supabase/server";
import { COLLECTIONS, type Collection } from "@/lib/workspace/types";

const KEEP = 7;
const BATCH = 40;
const BUDGET_MS = 45_000;
const PAGE = 1000;

type Admin = ReturnType<typeof createAdminClient>;

async function allRows(admin: Admin, table: Collection, userId: string) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from(table)
      .select("*")
      .eq("user_id", userId)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

/**
 * The daily job. Backs up the accounts that waited longest (up to 40 a run, within 45 seconds so it never
 * times out as sign-ups grow), keeping each account's newest 7 snapshots, then clears expired rate-limit
 * buckets and GitHub delivery ids older than a week. File contents stay in Storage; backups list them.
 */
export async function runMaintenance() {
  const admin = createAdminClient();
  const started = Date.now();
  const { error: beat } = await admin.from("heartbeat").update({ beat_at: new Date().toISOString() }).eq("id", 1);
  if (beat) throw new Error(beat.message);

  const day = new Date().toISOString().slice(0, 10);
  const waited = new Date(Date.now() - 20 * 3_600_000).toISOString();
  const { data: profiles, error } = await admin
    .from("profiles")
    .select("*")
    .or(`backed_up_at.is.null,backed_up_at.lt.${waited}`)
    .order("backed_up_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) throw new Error(error.message);

  let saved = 0;
  for (const profile of profiles) {
    if (Date.now() - started > BUDGET_MS) break;
    const snapshot: Record<string, unknown> = { exported_at: new Date().toISOString(), profile };
    for (const name of COLLECTIONS) snapshot[name] = await allRows(admin, name, profile.id);
    const { error: upload } = await admin.storage
      .from("backups")
      .upload(`${profile.id}/${day}.json`, new Blob([JSON.stringify(snapshot)], { type: "application/json" }), { upsert: true, contentType: "application/json" });
    if (upload) throw new Error(`backup upload: ${upload.message}`);
    await admin.from("profiles").update({ backed_up_at: new Date().toISOString() }).eq("id", profile.id);
    saved += 1;
    const { data: files } = await admin.storage.from("backups").list(profile.id, { limit: 100, sortBy: { column: "name", order: "desc" } });
    const old = (files ?? []).slice(KEEP).map((f) => `${profile.id}/${f.name}`);
    if (old.length) await admin.storage.from("backups").remove(old);
  }

  await admin
    .from("github_deliveries")
    .delete()
    .lt("received_at", new Date(Date.now() - 7 * 86_400_000).toISOString());
  await admin.from("rate_limits").delete().lt("reset_at", new Date().toISOString());
  return { saved };
}
