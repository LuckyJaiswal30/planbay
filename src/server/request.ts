import "server-only";
import { headers } from "next/headers";
import { serverEnv } from "./env";

/** The caller's IP and browser, trimmed to the lengths the database accepts. Vercel sets x-real-ip. */
export async function requestInfo() {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return { ip: ip.slice(0, 64), userAgent: (h.get("user-agent") ?? "").slice(0, 300) };
}

/** The public address of the site, used in email links. Production must set SITE_URL so links can't be pointed elsewhere by a Host header. */
export async function siteOrigin() {
  const configured = serverEnv().SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") throw new Error("Set SITE_URL so email links point at your own domain.");
  return `http://${(await headers()).get("host") ?? "localhost:3000"}`;
}
