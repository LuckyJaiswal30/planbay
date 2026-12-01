import { expect, test } from "@playwright/test";
import { latestLink } from "./mailbox";

const email = `e2e-${Date.now()}@shipdeck.test`;
const password = `E2e-${crypto.randomUUID()}`;

test("a new account signs up, works in its own workspace and deletes itself", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Robin Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(`Check ${email} for a link`)).toBeVisible();

  await page.goto(await latestLink(email));
  await expect(page.getByRole("heading", { name: /Robin/ })).toBeVisible();
  await page.getByRole("button", { name: "Load a sample workspace" }).click();
  await expect(page.getByText("Sample workspace loaded")).toBeVisible();

  await page.getByRole("link", { name: "Tasks" }).first().click();
  const add = page.getByRole("button", { name: "Add a task", exact: true }).first();
  await add.click();
  await page.getByLabel("New task title").fill("Ship the end-to-end tests");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Added Ship the end-to-end tests")).toBeVisible();
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Ship the end-to-end tests" })).toBeVisible();

  await page.getByRole("button", { name: /account$/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Robin/ })).toBeVisible();

  await page.goto("/settings?tab=data");
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByLabel(`Type ${email} to confirm`).fill(email);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL(/notice=deleted/);
  await expect(page.getByText("Your account and everything in it has been deleted.")).toBeVisible();
});
