import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown, plainText, prefixLines, toggleTask, wrapSelection } from "./markdown";

describe("parseMarkdown", () => {
  it("reads headings, lists, checklists, quotes, code and paragraphs", () => {
    const blocks = parseMarkdown("# Title\n- one\n- [x] done\n> quoted\n```\nconst a = 1;\n```\nfirst\nsecond");
    expect(blocks.map((b) => b.type)).toEqual(["heading", "list", "quote", "code", "paragraph"]);
    const list = blocks[1] as Extract<(typeof blocks)[number], { type: "list" }>;
    expect(list.items[1]).toMatchObject({ checked: true, line: 2 });
    expect(blocks[3]).toEqual({ type: "code", text: "const a = 1;" });
  });

  it("reads inline marks and only http links", () => {
    expect(parseInline("a `b` **c** *d* [e](https://x.dev)").map((t) => t.type)).toEqual(["text", "code", "text", "bold", "text", "italic", "text", "link"]);
    expect(parseInline("[bad](javascript:alert(1))")).toEqual([{ type: "text", text: "[bad](javascript:alert(1))" }]);
  });
});

describe("editing", () => {
  it("toggles checklist items", () => {
    expect(toggleTask("- [ ] a\n- [x] b", 0)).toBe("- [x] a\n- [x] b");
    expect(toggleTask("- [ ] a\n- [x] b", 1)).toBe("- [ ] a\n- [ ] b");
  });

  it("wraps a selection or inserts a placeholder", () => {
    expect(wrapSelection("say hi", 4, 6, "**", "bold").text).toBe("say **hi**");
    expect(wrapSelection("", 0, 0, "`", "code")).toEqual({ text: "`code`", start: 1, end: 5 });
  });

  it("adds and removes line prefixes", () => {
    expect(prefixLines("a\nb", 0, 3, "- ").text).toBe("- a\n- b");
    expect(prefixLines("- a\n- b", 0, 7, "- ").text).toBe("a\nb");
    expect(prefixLines("a\n", 2, 2, "- [ ] ")).toEqual({ text: "a\n- [ ] ", start: 8, end: 8 });
    expect(prefixLines("- x", 3, 3, "- ")).toMatchObject({ text: "x", start: 1 });
  });

  it("makes plain previews", () => {
    expect(plainText("# Hi\n- [ ] **do** it")).toBe("Hi do it");
  });
});
