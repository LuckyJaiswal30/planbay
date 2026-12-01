import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { serverEnv } from "@/server/env";
import { runMaintenance } from "@/server/maintenance";

export const maxDuration = 60;

const authorized = (header: string | null, secret: string | undefined) => {
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
};

/** Called once a day by Vercel Cron, which sends CRON_SECRET as a bearer token. */
export async function GET(request: NextRequest) {
  if (!authorized(request.headers.get("authorization"), serverEnv().CRON_SECRET)) return new Response("Unauthorized", { status: 401 });
  try {
    const { saved } = await runMaintenance();
    return Response.json({ ok: true, backups: saved });
  } catch (e) {
    console.error(e);
    return Response.json({ ok: false, error: "Maintenance failed. Check the function logs." }, { status: 500 });
  }
}
