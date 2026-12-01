import { expect, test } from "@playwright/test";

test("guests see the landing page with a strict content security policy", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => m.type() === "error" && /Content Security Policy/i.test(m.text()) && violations.push(m.text()));
  const response = await page.goto("/");
  const csp = response?.headers()["content-security-policy"] ?? "";
  expect(csp).toContain("'strict-dynamic'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plan the week. Ship the work.");
  await page.getByRole("link", { name: "See the features" }).click();
  await expect(page.getByRole("heading", { name: "Everything a week needs" })).toBeVisible();
  expect(violations).toEqual([]);
});

test("the legal pages are public", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy policy" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of service" })).toBeVisible();
});

test("workspace pages send guests to sign in and come back after", async ({ page }) => {
  await page.goto("/tasks");
  await expect(page).toHaveURL(/\/login\?next=%2Ftasks$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("the daily job refuses requests without the secret", async ({ request }) => {
  expect((await request.get("/api/cron/daily")).status()).toBe(401);
});
