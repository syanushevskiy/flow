import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({
  features: "e2e/features/*.feature",
  steps: "e2e/steps/*.ts",
});

export default defineConfig({
  testDir,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: "html",
  use: {
    baseURL: "http://localhost:5774",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "edge",
      use: { channel: "msedge" },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter com.db.tws.xsight.flow.main dev",
      port: 5773,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "pnpm --filter com.db.tws.xsight.flow.playground dev",
      port: 5774,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
