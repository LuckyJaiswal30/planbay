import "server-only";
import { redirect } from "next/navigation";
import { COLLECTIONS, type Collection, type DateRange, type Workspace } from "@/lib/workspace/types";
import { requireMember } from "./session";

export const without = (row: object, keys: string[]) => Object.fromEntries(Object.entries(row).filter(([k]) => !keys.includes(k)));

/** Loads everything the signed-in member owns. Time blocks are limited to a date range and the feed to its latest entries. */
export async function loadWorkspace(range: DateRange): Promise<Workspace> {
  const { supabase, userId } = await requireMember();

  const query = (name: Collection) => {
    const q = supabase.from(name).select("*");
    if (name === "blocks") return q.gte("date", range.from).lte("date", range.to).order("date").order("start_min");
    if (name === "activity") return q.order("created_at", { ascending: false }).limit(60);
    if (name === "interruptions") return q.gte("at", range.from).order("at");
    return q.order("created_at");
  };

  const [profile, ...results] = await Promise.all([supabase.from("profiles").select("*").eq("id", userId).maybeSingle(), ...COLLECTIONS.map(query)]);
  if (profile.error) throw new Error(profile.error.message);

  let profileRow = profile.data;
  if (!profileRow) {
    const created = await supabase.from("profiles").insert({ id: userId }).select("*").single();
    if (created.error?.code === "42501") redirect("/auth/signout");
    if (created.error) throw new Error(created.error.message);
    profileRow = created.data;
  }

  const workspace: Record<string, unknown> = { profile: without(profileRow, ["created_at", "updated_at", "backed_up_at"]) };
  results.forEach((result, i) => {
    if (result.error) throw new Error(result.error.message);
    workspace[COLLECTIONS[i]] = (result.data ?? []).map((row) => without(row, ["user_id"]));
  });
  return workspace as Workspace;
}
