import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { latestLink } from "./mailbox";

const email = `auth-${Date.now()}@planbay.test`;
const first = `Au-${crypto.randomUUID()}`;
const second = `Au-${crypto.randomUUID()}`;

/** The current six-digit code for a base32 authenticator key (RFC 6238), as an authenticator app would show it. */
function totp(secret: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

async function signOut(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /account$/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

async function signIn(page: Page, password: string) {
  await expect(page.getByLabel("Password")).toHaveValue("");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("sign-up, sign-in, password reset, two-step sign-in, the daily job and deletion all work", async ({ page, request }) => {
  test.setTimeout(240_000);
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Auth Check");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(first);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(`Check ${email} for a link`)).toBeVisible();
  await page.goto(await latestLink(email));
  await expect(page.getByRole("heading", { name: /Auth/ })).toBeVisible();
  await page.getByRole("button", { name: "Load a sample workspace" }).click();
  await expect(page.getByText("Sample workspace loaded")).toBeVisible();

  await signOut(page);
  await signIn(page, "wrong-password-123");
  await expect(page.getByRole("alert")).toBeVisible();
  await signIn(page, first);
  await expect(page.getByRole("heading", { name: /Auth/ })).toBeVisible();

  await signOut(page);
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/Check your inbox/i).first()).toBeVisible();
  await page.waitForTimeout(1500);
  await page.goto(await latestLink(email));
  await expect(page).toHaveURL(/update-password/);
  await page.getByRole("textbox", { name: /^New password/ }).fill(second);
  await page.getByLabel("Repeat the new password").fill(second);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: /Auth/ })).toBeVisible();
  const mails = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
  expect(mails.messages.map((m: { Subject: string }) => m.Subject)).toContain("Your Planbay password was changed");
  await signOut(page);
  await signIn(page, first);
  await expect(page.getByRole("alert")).toBeVisible();
  await signIn(page, second);
  await expect(page.getByRole("heading", { name: /Auth/ })).toBeVisible();

  await page.goto("/settings?tab=security");
  await page.getByRole("button", { name: "Set up an authenticator app" }).click();
  const secret = (await page
    .locator("code")
    .filter({ hasText: /^[A-Z2-7]{16,}=*$/ })
    .first()
    .textContent())!.trim();
  await page.getByLabel("Code from the app").fill(totp(secret));
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText(/^On\. Signing in asks for a code/)).toBeVisible();
  await signOut(page);
  await signIn(page, second);
  await expect(page).toHaveURL(/\/verify/);
  await page.getByLabel("Code").fill("000000");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.waitForTimeout(31_000);
  await page.getByLabel("Code").fill(totp(secret));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: /Auth/ })).toBeVisible({ timeout: 20_000 });

  const cron = readFileSync(".env.local", "utf8")
    .match(/^CRON_SECRET=(.+)$/m)![1]
    .trim();
  expect((await request.get("/api/cron/daily")).status()).toBe(401);
  expect((await request.get("/api/cron/daily", { headers: { authorization: `Bearer ${cron}` } })).status()).toBe(200);

  await page.goto("/settings?tab=data");
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByLabel(`Type ${email} to confirm`).fill(email);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL(/notice=deleted/);
});
