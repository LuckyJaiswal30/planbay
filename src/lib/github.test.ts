import { describe, expect, it } from "vitest";
import { keysIn, planMoves, type TaskRef } from "./github";

const tasks = (status = "todo") => new Map<string, TaskRef>([["API-12", { id: "t12", key: "API-12", status }]]);
const repository = { full_name: "me/api", default_branch: "main" };
const push = (ref: string, message: string) => ({ ref, repository, commits: [{ id: "abcdef1234", message }] });
const pr = (action: string, fields: object = {}) => ({
  action,
  repository,
  pull_request: { number: 7, title: "Refunds for API-12", body: null, head: { ref: "feature" }, ...fields },
});

describe("GitHub task moves", () => {
  it("finds task keys", () => {
    expect(keysIn("API-12 and SITE-3, not api-4 or X-1")).toEqual(["API-12", "SITE-3"]);
  });

  it("starts a task from a commit and finishes it from a closing commit on the default branch", () => {
    expect(planMoves("push", push("refs/heads/feature", "work on API-12"), tasks())[0].to).toBe("doing");
    expect(planMoves("push", push("refs/heads/main", "fixes API-12"), tasks())[0].to).toBe("done");
    expect(planMoves("push", push("refs/heads/feature", "fixes API-12"), tasks())[0].to).toBe("doing");
  });

  it("moves to review on an open pull request and done when it merges", () => {
    expect(planMoves("pull_request", pr("opened"), tasks())[0].to).toBe("review");
    expect(planMoves("pull_request", pr("opened", { draft: true }), tasks())).toEqual([]);
    expect(planMoves("pull_request", pr("closed", { merged: true }), tasks())[0].to).toBe("done");
    expect(planMoves("pull_request", pr("closed", { merged: false }), tasks())).toEqual([]);
  });

  it("never moves a task backwards and ignores bad payloads", () => {
    expect(planMoves("push", push("refs/heads/feature", "API-12"), tasks("review"))).toEqual([]);
    expect(planMoves("push", { nope: true }, tasks())).toEqual([]);
  });
});
