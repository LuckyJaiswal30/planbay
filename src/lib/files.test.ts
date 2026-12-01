import { describe, expect, it } from "vitest";
import { kindOf, storedType } from "./files";

describe("files", () => {
  it("sorts files into kinds", () => {
    expect(kindOf({ name: "shot.png", mime: "image/png" })).toBe("image");
    expect(kindOf({ name: "app.tsx", mime: "" })).toBe("code");
    expect(kindOf({ name: "spec.pdf", mime: "application/pdf" })).toBe("doc");
    expect(kindOf({ name: "logs.tar.gz", mime: "" })).toBe("archive");
  });

  it("stores anything that could run in a browser as plain bytes", () => {
    expect(storedType("text/html")).toBe("application/octet-stream");
    expect(storedType("image/svg+xml")).toBe("application/octet-stream");
    expect(storedType("image/png")).toBe("image/png");
    expect(storedType("video/mp4")).toBe("video/mp4");
  });
});
