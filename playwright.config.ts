import { defineConfig, devices } from "@playwright/test";

const ci = Boolean(process.env.CI);

/**
 * End-to-end tests against a real build and the local Supabase stack (npx supabase start). Locally they
 * drive the installed Google Chrome; CI installs Chromium.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? "github" : "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: ci ? undefined : "chrome" } }],
  webServer: { command: "npm run build && npm run start", url: "http://localhost:3000/welcome", reuseExistingServer: !ci, timeout: 240_000 },
});
