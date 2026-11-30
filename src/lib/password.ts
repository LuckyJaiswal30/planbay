import * as z from "zod";

export const MIN_PASSWORD = 10;

export const newPassword = z
  .string()
  .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`)
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Use 72 bytes or fewer.")
  .refine((v) => new Set(v).size >= 5, "Use more than a few different characters.");

const LABELS = ["", "Too short", "Okay", "Strong", "Very strong"];

/** A rough strength score from 0 to 4 for the meter under password fields. The breach check on save is what really counts. */
export function passwordStrength(value: string) {
  if (!value) return { score: 0, label: `At least ${MIN_PASSWORD} characters` };
  if (value.length < MIN_PASSWORD) return { score: 1, label: LABELS[1] };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(value)).length;
  const score = Math.max(2, Math.min(4, 1 + Math.floor(value.length / 6) + (kinds >= 3 ? 1 : 0) - (new Set(value).size < 6 ? 1 : 0)));
  return { score, label: LABELS[score] };
}
