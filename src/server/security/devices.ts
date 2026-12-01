import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { browserName } from "@/lib/security-events";
import { createAdminClient } from "@/lib/supabase/server";
import { serverEnv } from "../env";
import { sendMail } from "../mail";
import { requestInfo, siteOrigin } from "../request";

const COOKIE = "sd_device";
const YEAR = 400 * 24 * 60 * 60;

/**
 * Recognises the browser by a random httpOnly cookie, storing only its HMAC. A sign-in from a browser the
 * account hasn't used before is logged, shown as a notification and, when mail is set up, emailed to the
 * owner. The account's very first browser isn't flagged. Never throws, so it can't block a sign-in.
 */
export async function noteSignIn(userId: string, email: string) {
  try {
    const jar = await cookies();
    const saved = jar.get(COOKIE)?.value;
    const token = saved && /^[a-f0-9]{64}$/.test(saved) ? saved : randomBytes(32).toString("hex");
    const hash = createHmac("sha256", serverEnv().SUPABASE_SECRET_KEY).update(`device:${token}`).digest("base64url");
    const admin = createAdminClient();
    const { data: known } = await admin.from("known_devices").select("device_hash").eq("user_id", userId);
    const { ip, userAgent } = await requestInfo();
    const label = browserName(userAgent).slice(0, 80);
    await admin.from("known_devices").upsert({ user_id: userId, device_hash: hash, label, ip, last_seen: new Date().toISOString() });
    jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: YEAR });
    if (!known?.length || known.some((d) => d.device_hash === hash)) return;

    const where = ip !== "unknown" ? ` from ${ip}` : "";
    await admin.from("security_events").insert({ user_id: userId, kind: "new_device", ip, user_agent: userAgent });
    await admin
      .from("activity")
      .insert({
        user_id: userId,
        kind: "security",
        text: `New sign-in: ${label}${where}. If this wasn't you, change your password and sign out everywhere.`,
        href: "/settings?tab=security",
      });
    await sendMail(
      email,
      "New sign-in to Shipdeck",
      `Your Shipdeck account was just signed in from ${label}${where} at ${new Date().toUTCString()}.\n\nIf this was you, there's nothing to do.\n\nIf it wasn't, change your password and choose Sign out everywhere: ${await siteOrigin()}/settings?tab=security`,
    );
  } catch (e) {
    console.error(e);
  }
}
