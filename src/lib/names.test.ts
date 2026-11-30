import { describe, expect, it } from "vitest";
import { firstName, graphemes, initials, isLongName } from "./names";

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
