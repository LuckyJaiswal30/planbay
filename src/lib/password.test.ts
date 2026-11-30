import { describe, expect, it } from "vitest";
import { newPassword, passwordStrength } from "./password";

describe("passwords", () => {
  it("needs ten characters with some variety", () => {
    expect(newPassword.safeParse("short").success).toBe(false);
    expect(newPassword.safeParse("aaaaaaaaaaaa").success).toBe(false);
    expect(newPassword.safeParse("plan the week 42").success).toBe(true);
  });

  it("refuses passwords bcrypt would cut off", () => {
    expect(newPassword.safeParse("é".repeat(40)).success).toBe(false);
  });

  it("rates longer, more varied passwords higher", () => {
    expect(passwordStrength("").score).toBe(0);
    expect(passwordStrength("abc").score).toBe(1);
    expect(passwordStrength("Plan-the-week-42!").score).toBeGreaterThan(passwordStrength("planweekly").score);
  });
});
