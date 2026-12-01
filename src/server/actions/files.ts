"use server";

import { schemas } from "@/lib/workspace/schema";
import type { FileItem } from "@/lib/workspace/types";
import { getSession } from "@/server/session";
import { without } from "@/server/workspace";

/**
 * Saves the row for a file that has just been uploaded. The database checks the path is in the member's
 * folder, reads the real size from Storage and enforces the quota, so the row returned is the truth.
 */
export async function saveFile(input: unknown): Promise<{ ok: true; file: FileItem } | { ok: false; error: string }> {
  const { supabase, claims } = await getSession();
  if (!claims) return { ok: false, error: "You are signed out. Sign in again to upload." };
  const parsed = schemas.files.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "The file details aren't valid." };
  if (!parsed.data.path.startsWith(`${claims.sub}/`)) return { ok: false, error: "Files must be stored in your own folder." };
  const { data, error } = await supabase
    .from("files")
    .upsert({ ...parsed.data, user_id: claims.sub })
    .select("*")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, file: without(data, ["user_id"]) as FileItem };
}

export async function storageUsage() {
  const { supabase, claims } = await getSession();
  if (!claims) return null;
  const { data } = await supabase.rpc("my_storage").single();
  return data ? { used: Number(data.used), quota: Number(data.quota) } : null;
}
