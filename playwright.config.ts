import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({
  features: "e2e/features/*.feature",
  steps: "e2e/steps/*.ts",
});

/**
 * Timeouts are env-overridable so slow laptops can dial in more headroom
 * without touching code. The defaults are deliberately generous: because
 * Playwright's `expect` and action waits auto-retry, a higher ceiling is
 * *free* on fast machines (the assertion returns the instant its
 * condition holds) and only ever spends extra wall-clock on the slow
 * machines that genuinely need it. Validation is gated on observable
 * state/events, not on these ceilings firing — they exist purely as a
 * safety net against a hung dev server or a wedged browser context.
 */
const num = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const TEST_TIMEOUT = num(process.env.E2E_TEST_TIMEOUT, 60_000);
const EXPECT_TIMEOUT = num(process.env.E2E_EXPECT_TIMEOUT, 15_000);
const ACTION_TIMEOUT = num(process.env.E2E_ACTION_TIMEOUT, 15_000);
const NAVIGATION_TIMEOUT = num(process.env.E2E_NAVIGATION_TIMEOUT, 30_000);
// Slow laptops choke on N parallel Edge contexts each running the iframe
// editor + WAAPI comet animations. `E2E_WORKERS=2 npm run test:e2e`
// trades wall-clock for stability; left unset, Playwright picks its CPU
// default.
const WORKERS = process.env.E2E_WORKERS ? num(process.env.E2E_WORKERS, 1) : undefined;

// Locally, reuse an already-running dev server for speed. But a stale server
// (an old `pnpm dev` on 5773/5774) silently tests old code — the stale-build
// flake class. CI never reuses (fresh checkout), and `pnpm test:e2e:fresh`
// sets E2E_FRESH=1 to force fresh, self-owned servers off a current build.
const REUSE_SERVER = !process.env.CI && !process.env.E2E_FRESH;

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: WORKERS,
  timeout: TEST_TIMEOUT,
  expect: { timeout: EXPECT_TIMEOUT },
  reporter: "html",
  use: {
    baseURL: "http://localhost:5774",
    trace: "on-first-retry",
    actionTimeout: ACTION_TIMEOUT,
    navigationTimeout: NAVIGATION_TIMEOUT,
  },
  projects: [
    {
      name: "edge",
      use: { channel: "msedge" },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter com.db.tws.xsight.flow.main dev",
      port: 5773,
      reuseExistingServer: REUSE_SERVER,
      timeout: 120_000,
    },
    {
      command: "pnpm --filter com.db.tws.xsight.flow.playground dev",
      port: 5774,
      reuseExistingServer: REUSE_SERVER,
      timeout: 120_000,
    },
  ],
});
