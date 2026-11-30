import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, createNonce } from "./csp";

describe("content security policy", () => {
  it("allows scripts only with the nonce and talks only to Supabase", () => {
    const csp = contentSecurityPolicy("abc", "https://x.supabase.co");
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).toContain("connect-src 'self' https://x.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("allows eval only in development", () => {
    expect(contentSecurityPolicy("abc", "http://127.0.0.1:54321", true)).toContain("'unsafe-eval'");
  });

  it("makes a new nonce every time", () => {
    expect(createNonce()).not.toBe(createNonce());
  });
});
