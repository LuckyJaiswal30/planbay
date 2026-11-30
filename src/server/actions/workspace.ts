"use server";

import * as z from "zod";
import { schemas, profileSchema, type Changes } from "@/lib/workspace/schema";
import { COLLECTIONS, type Block, type DateRange } from "@/lib/workspace/types";
import { getSession } from "@/server/session";
import { loadWorkspace, without } from "@/server/workspace";

export type SaveResult = { ok: true } | { ok: false; error: string };

const range = z.object({ from: z.iso.date(), to: z.iso.date() });
const ids = z.array(z.uuid()).max(5000);
const reason = (error: z.ZodError) => error.issues[0]?.message ?? "invalid data";

/**
 * Saves a batch of changes from the browser. The session is checked again, every row is validated, and
 * writes go through row level security, so a row can only ever land in the caller's own workspace.
 */
export async function persist(changes: Changes): Promise<SaveResult> {
  const { supabase, claims } = await getSession();
  if (!claims) return { ok: false, error: "You are signed out. Sign in again to save changes." };
  const userId = claims.sub;

  try {
    for (const name of COLLECTIONS) {
      const rows = changes.upsert?.[name];
      if (!rows?.length) continue;
      const parsed = z.array(schemas[name]).max(5000).safeParse(rows);
      if (!parsed.success) return { ok: false, error: `Some ${name} could not be saved: ${reason(parsed.error)}` };
      const { error } = await supabase.from(name).upsert(parsed.data.map((row) => ({ ...row, user_id: userId })) as never);
      if (error) return { ok: false, error: error.message };
    }

    for (const name of COLLECTIONS.toReversed()) {
      const remove = changes.remove?.[name];
      if (!remove?.length) continue;
      const parsed = ids.safeParse(remove);
      if (!parsed.success) return { ok: false, error: "Some items could not be deleted." };
      const { error } = await supabase.from(name).delete().in("id", parsed.data);
      if (error) return { ok: false, error: error.message };
    }

    if (changes.profile) {
      const parsed = profileSchema.safeParse(changes.profile);
      if (!parsed.success) return { ok: false, error: `Settings could not be saved: ${reason(parsed.error)}` };
      const { error } = await supabase.from("profiles").update(parsed.data).eq("id", userId);
      if (error) return { ok: false, error: error.message };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Saving failed." };
  }
  return { ok: true };
}

export async function fetchWorkspace(dates: DateRange) {
  return loadWorkspace(range.parse(dates));
}

export async function fetchBlocks(dates: DateRange): Promise<Block[]> {
  const { from, to } = range.parse(dates);
  const { supabase, claims } = await getSession();
  if (!claims) return [];
  const { data, error } = await supabase.from("blocks").select("*").gte("date", from).lte("date", to).order("date").order("start_min");
  if (error) throw new Error(error.message);
  return data.map((row) => without(row, ["user_id"]) as Block);
}
