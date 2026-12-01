import { describe, expect, it } from "vitest";
import { needsSecondStep } from "./two-step";

describe("needsSecondStep", () => {
  it("asks only accounts with an authenticator that haven't passed the check", () => {
    expect(needsSecondStep({ has_mfa: true, aal: "aal1" })).toBe(true);
    expect(needsSecondStep({ has_mfa: true, aal: "aal2" })).toBe(false);
    expect(needsSecondStep({ has_mfa: true, aal: "aal1", passkey_verified: true })).toBe(false);
    expect(needsSecondStep({ has_mfa: false, aal: "aal1" })).toBe(false);
    expect(needsSecondStep(null)).toBe(false);
  });
});
