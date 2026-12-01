const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Splits text into what a reader sees as single characters, so emoji and accented letters are never cut in half. */
export const graphemes = (text: string) => Array.from(segmenter.segment(text), (s) => s.segment);

const words = (name: string) => name.trim().split(/\s+/).filter(Boolean);

export const firstName = (fullName: string) => words(fullName)[0] ?? "";

/** Past this many characters a greeting switches to a smaller size, so long names still fit on a phone. */
const LONG_NAME = 12;

export const isLongName = (name: string) => graphemes(name).length > LONG_NAME;

export function initials(fullName: string, email: string) {
  const parts = words(fullName);
  const picked = parts.length > 1 ? [parts[0], parts.at(-1)!] : parts;
  const letters = picked.length ? picked.map((p) => graphemes(p)[0]).join("") : (graphemes(email)[0] ?? "?");
  return letters.toLocaleUpperCase();
}

/** "1 task", "3 tasks": a count with the word that fits it. */
export const counted = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** Lowercases only the first letter, so a label like "Tomorrow" reads mid-sentence while "8 Dec" keeps its month. */
export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
