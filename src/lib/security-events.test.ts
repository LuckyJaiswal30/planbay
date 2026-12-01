import { describe, expect, it } from "vitest";
import { browserName } from "./security-events";

describe("browserName", () => {
  it("names common browsers and systems", () => {
    expect(browserName("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15")).toBe("Safari on macOS");
    expect(browserName("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36 Edg/140.0")).toBe("Edge on Windows");
    expect(browserName(null)).toBe("Unknown device");
  });
});
