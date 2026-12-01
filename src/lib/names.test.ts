import { describe, expect, it } from "vitest";
import { counted, firstName, graphemes, initials, isLongName, lowerFirst } from "./names";

describe("names", () => {
  it("takes the first word of a full name", () => {
    expect(firstName("  Ada   Lovelace ")).toBe("Ada");
    expect(firstName("")).toBe("");
  });

  it("never splits emoji or combined letters", () => {
    expect(graphemes("👩🏽‍💻é")).toHaveLength(2);
    expect(initials("Émile Zola", "")).toBe("ÉZ");
  });

  it("falls back to the email for initials", () => {
    expect(initials("", "sam@example.com")).toBe("S");
    expect(initials("Maria José Carreño Quiñones", "")).toBe("MQ");
  });

  it("flags names too long for a large greeting", () => {
    expect(isLongName("Lucky")).toBe(false);
    expect(isLongName("Wolfeschlegelsteinhausen")).toBe(true);
  });
});

describe("counted", () => {
  it("picks the singular or plural word", () => {
    expect(counted(1, "file")).toBe("1 file");
    expect(counted(0, "file")).toBe("0 files");
    expect(counted(2, "person", "people")).toBe("2 people");
  });
});

describe("lowerFirst", () => {
  it("lowercases only the first letter", () => {
    expect(lowerFirst("Tomorrow")).toBe("tomorrow");
    expect(lowerFirst("8 Dec")).toBe("8 Dec");
  });
});
