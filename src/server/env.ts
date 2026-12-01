import "server-only";
import * as z from "zod";

const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

const schema = z.object({
  SUPABASE_SECRET_KEY: z.string().startsWith("sb_secret_", "must be a secret key (sb_secret_…)"),
  SITE_URL: optional(z.url()),
  CRON_SECRET: optional(z.string().min(16, "must be at least 16 characters")),
  RESEND_API_KEY: optional(z.string().startsWith("re_", "must start with re_")),
  ALERT_FROM: optional(z.string().min(3)),
});

let parsed: z.infer<typeof schema> | undefined;

/** Server-only settings, checked once on first use so a missing key fails loudly instead of halfway through a request. */
export function serverEnv() {
  if (parsed) return parsed;
  const result = schema.safeParse(process.env);
  if (!result.success) throw new Error(`Missing or invalid settings: ${result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(", ")}`);
  parsed = result.data;
  return parsed;
}
