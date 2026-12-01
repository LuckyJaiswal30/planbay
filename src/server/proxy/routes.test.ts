import { describe, expect, it } from "vitest";
import { decide, safeNext } from "./routes";

describe("route rules", () => {
  it("shows guests the landing page at / and sends them to sign in elsewhere", () => {
    expect(decide("/", "guest")).toEqual({ type: "rewrite", to: "/welcome" });
    expect(decide("/login", "guest")).toEqual({ type: "next" });
    expect(decide("/privacy", "guest")).toEqual({ type: "next" });
    expect(decide("/auth/confirm", "guest")).toEqual({ type: "next" });
    expect(decide("/tasks", "guest")).toEqual({ type: "redirect", to: "/login?next=%2Ftasks" });
  });

  it("keeps members out of guest pages", () => {
    expect(decide("/login", "member")).toEqual({ type: "redirect", to: "/" });
    expect(decide("/welcome", "member")).toEqual({ type: "redirect", to: "/" });
    expect(decide("/tasks", "member")).toEqual({ type: "next" });
    expect(decide("/terms", "member")).toEqual({ type: "next" });
  });

  it("does not treat lookalike paths as open", () => {
    expect(decide("/authority", "guest").type).toBe("redirect");
    expect(decide("/login-help", "guest").type).toBe("redirect");
  });

  it("only returns to paths on this site", () => {
    expect(safeNext("/planner?week=2")).toBe("/planner?week=2");
    expect(safeNext("//evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });

  it("holds unverified members at the two-step check", () => {
    expect(decide("/tasks", "unverified")).toEqual({ type: "redirect", to: "/verify?next=%2Ftasks" });
    expect(decide("/login", "unverified")).toEqual({ type: "redirect", to: "/verify" });
    expect(decide("/verify", "unverified")).toEqual({ type: "next" });
    expect(decide("/auth/signout", "unverified")).toEqual({ type: "next" });
  });

  it("sends verified members on from the check", () => {
    expect(decide("/verify", "member", "/planner")).toEqual({ type: "redirect", to: "/planner" });
    expect(decide("/verify", "member", "//evil.example")).toEqual({ type: "redirect", to: "/" });
    expect(decide("/verify", "guest")).toEqual({ type: "redirect", to: "/login" });
  });
});
