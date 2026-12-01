import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import * as z from "zod";
import { planMoves, type TaskRef } from "@/lib/github";
import { createAdminClient } from "@/lib/supabase/server";
import { hitLimits } from "@/server/security/rate-limit";

const MAX_BODY = 1_000_000;

function validSignature(secret: string, body: string, header: string) {
  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(body).digest("hex")}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Receives GitHub push and pull_request events for one account's hook. Each request must be signed with
 * the hook's secret (HMAC-SHA256), each delivery id is accepted once, and because the secret key skips
 * row level security every read and write is scoped to the hook owner by hand.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/github/[id]">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return new Response("Too large", { status: 413 });
  const body = await request.text();
  if (body.length > MAX_BODY) return new Response("Too large", { status: 413 });

  const admin = createAdminClient();
  const { data: hook } = await admin.from("github_hooks").select("id, user_id, secret").eq("id", id).maybeSingle();
  if (!hook || !validSignature(hook.secret, body, request.headers.get("x-hub-signature-256") ?? "")) return new Response("Unauthorized", { status: 401 });
  if (await hitLimits([{ key: `github:${hook.id}`, max: 120, windowSeconds: 60 }])) return new Response("Slow down", { status: 429 });

  const delivery = request.headers.get("x-github-delivery")?.slice(0, 64);
  if (delivery) {
    const { error } = await admin.from("github_deliveries").insert({ id: delivery, hook_id: hook.id });
    if (error?.code === "23505") return Response.json({ ok: true, duplicate: true });
    if (error) return Response.json({ ok: false }, { status: 500 });
  }

  const event = request.headers.get("x-github-event") ?? "";
  const now = new Date().toISOString();
  const seen = (summary: string) =>
    admin
      .from("github_hooks")
      .update({ last_event: summary.slice(0, 200), last_delivery_at: now })
      .eq("id", hook.id);
  if (event === "ping") {
    await seen("Connected");
    return Response.json({ ok: true });
  }
  if (event !== "push" && event !== "pull_request") return Response.json({ ok: true, ignored: event }, { status: 202 });

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  const [{ data: projects }, { data: rows }] = await Promise.all([
    admin.from("projects").select("id, key").eq("user_id", hook.user_id),
    admin.from("tasks").select("id, project_id, number, status").eq("user_id", hook.user_id),
  ]);
  const projectKey = new Map((projects ?? []).map((p) => [p.id, p.key]));
  const tasks = new Map<string, TaskRef>(
    (rows ?? []).map((t) => {
      const key = `${(t.project_id && projectKey.get(t.project_id)) || "TASK"}-${t.number}`;
      return [key, { id: t.id, key, status: t.status }];
    }),
  );

  const moves = planMoves(event, payload, tasks);
  for (const move of moves) {
    await admin
      .from("tasks")
      .update({ status: move.to, done_at: move.to === "done" ? now : null })
      .eq("id", move.task.id)
      .eq("user_id", hook.user_id);
  }
  if (moves.length) await admin.from("activity").insert(moves.map((m) => ({ user_id: hook.user_id, kind: "github", text: m.text, href: `/tasks?open=${m.task.id}` })));
  const label = event === "push" ? "Push" : "Pull request";
  await seen(moves.length ? `${label}: moved ${moves.length} ${moves.length === 1 ? "task" : "tasks"}` : `${label}: no task keys`);
  return Response.json({ ok: true, moved: moves.length });
}
