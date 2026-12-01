/**
 * A small Markdown subset for notes: headings, lists, checklists, quotes, code blocks, and inline
 * code, bold, italics and http(s) links. Parsing is separate from rendering so it can be tested and so
 * nothing in a note is ever treated as HTML.
 */
export type Inline = { type: "text" | "code" | "bold" | "italic"; text: string } | { type: "link"; text: string; href: string };

export type ListItem = { content: Inline[]; line: number; checked?: boolean };

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; content: Inline[] }
  | { type: "code"; text: string }
  | { type: "list"; ordered: boolean; items: ListItem[] }
  | { type: "quote"; content: Inline[] }
  | { type: "paragraph"; lines: Inline[][] };

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
const LIST = /^\s*([-*]|\d+\.)\s+/;
const BLOCK_START = /^(#{1,3}\s|```|>\s|\s*([-*]|\d+\.)\s)/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const token = match[0];
    if (match.index > last) out.push({ type: "text", text: text.slice(last, match.index) });
    if (token.startsWith("`")) out.push({ type: "code", text: token.slice(1, -1) });
    else if (token.startsWith("**")) out.push({ type: "bold", text: token.slice(2, -2) });
    else if (token.startsWith("*")) out.push({ type: "italic", text: token.slice(1, -1) });
    else {
      const [, label, href] = token.match(/^\[([^\]]+)\]\((.+)\)$/)!;
      out.push({ type: "link", text: label, href });
    }
    last = match.index + token.length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r/g, "").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      blocks.push({ type: "code", text: code.join("\n") });
      i++;
    } else if (/^#{1,3}\s/.test(line)) {
      const [, hashes, text] = line.match(/^(#{1,3})\s+(.*)$/)!;
      blocks.push({ type: "heading", level: hashes.length as 1 | 2 | 3, content: parseInline(text) });
      i++;
    } else if (LIST.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: ListItem[] = [];
      for (; i < lines.length && LIST.test(lines[i]); i++) {
        const text = lines[i].replace(LIST, "");
        const task = text.match(/^\[( |x)\]\s+(.*)$/i);
        items.push(task ? { content: parseInline(task[2]), line: i, checked: task[1].toLowerCase() === "x" } : { content: parseInline(text), line: i });
      }
      blocks.push({ type: "list", ordered, items });
    } else if (line.startsWith("> ")) {
      blocks.push({ type: "quote", content: parseInline(line.slice(2)) });
      i++;
    } else if (!line.trim()) {
      i++;
    } else {
      const paragraph: Inline[][] = [];
      for (; i < lines.length && lines[i].trim() && !BLOCK_START.test(lines[i]); i++) paragraph.push(parseInline(lines[i]));
      blocks.push({ type: "paragraph", lines: paragraph });
    }
  }
  return blocks;
}

/** Flips a checklist item on the given line. */
export function toggleTask(source: string, line: number) {
  const lines = source.split("\n");
  const current = lines[line];
  if (current === undefined) return source;
  lines[line] = current.includes("[ ]") ? current.replace("[ ]", "[x]") : current.replace(/\[x\]/i, "[ ]");
  return lines.join("\n");
}

export type Edit = { text: string; start: number; end: number };

/** Wraps the selection in a marker, like **bold**, or inserts a placeholder when nothing is selected. */
export function wrapSelection(text: string, start: number, end: number, mark: string, placeholder: string): Edit {
  const inner = text.slice(start, end) || placeholder;
  return { text: text.slice(0, start) + mark + inner + mark + text.slice(end), start: start + mark.length, end: start + mark.length + inner.length };
}

/** Adds a prefix like "- " to every selected line, or removes it when all of them already have it. */
export function prefixLines(text: string, start: number, end: number, prefix: string): Edit {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const selected = text.slice(from, end).split("\n");
  const remove = selected.every((l) => l.startsWith(prefix));
  const next = selected.map((l) => (remove ? l.slice(prefix.length) : prefix + l)).join("\n");
  if (start === end) {
    const caret = Math.max(from, start + (remove ? -prefix.length : prefix.length));
    return { text: text.slice(0, from) + next + text.slice(end), start: caret, end: caret };
  }
  return { text: text.slice(0, from) + next + text.slice(end), start: from, end: from + next.length };
}

/** Plain text for previews: markers and checkboxes removed, whitespace collapsed. */
export const plainText = (source: string) =>
  source
    .replace(/\[( |x)\]/gi, "")
    .replace(/[#*`>-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
