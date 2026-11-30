import "server-only";
import { createHash } from "node:crypto";

/**
 * How many times a password appears in known breaches, from Have I Been Pwned. Only the first five
 * characters of its SHA-1 hash leave the server (k-anonymity). Returns null when the service is down,
 * so sign-up never breaks because of it.
 */
export async function timesBreached(password: string): Promise<number | null> {
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true", "User-Agent": "Shipdeck password check" },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const match = (await res.text()).split("\n").find((line) => line.startsWith(hash.slice(5)));
    return match ? Number(match.split(":")[1]) || 0 : 0;
  } catch {
    return null;
  }
}
