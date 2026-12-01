import "server-only";
import { serverEnv } from "./env";

/** Sends a plain-text email through Resend when RESEND_API_KEY and ALERT_FROM are set. Returns false otherwise, so callers never wait on mail. */
export async function sendMail(to: string, subject: string, text: string) {
  const { RESEND_API_KEY: key, ALERT_FROM: from } = serverEnv();
  if (!key || !from || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
