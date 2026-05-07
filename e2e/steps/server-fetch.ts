import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

/**
 * Steps for `server-fetch.feature` — exercise the playground's "Load From
 * Server" panel against routes mocked by Playwright. Fixtures are inlined
 * (not imported from `flow-data-examples`) so the e2e directory carries
 * no workspace package dependency at the Node module-resolution level.
 */
const { Given: given, When: when, Then: then } = createBdd();

/** Minimal 3-node envelope used by the happy-path scenario. */
const SERVER_FIXTURES: Record<string, unknown> = {
  "Three Node Flow": {
    data: {
      kind: "layout",
      nodes: [
        {
          id: "a",
          type: "regular",
          title: "Node A",
          position: { x: 0, y: 0 },
          data: {},
        },
        {
          id: "b",
          type: "regular",
          title: "Node B",
          position: { x: 250, y: 0 },
          data: {},
        },
        {
          id: "c",
          type: "regular",
          title: "Node C",
          position: { x: 500, y: 0 },
          data: {},
        },
      ],
      edges: [
        { id: "ab", source: "a", target: "b" },
        { id: "bc", source: "b", target: "c" },
      ],
    },
  },
};

given(
  "the server returns the {string} example for {string}",
  async ({ page }, exampleName: string, path: string) => {
    const fixture = SERVER_FIXTURES[exampleName];
    if (!fixture) throw new Error(`unknown e2e fixture: ${exampleName}`);
    await page.route(`**${path}`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fixture),
      }),
    );
  },
);

given(
  "the server returns HTTP {int} for {string}",
  async ({ page }, status: number, path: string) => {
    await page.route(`**${path}`, (route) =>
      route.fulfill({ status, contentType: "text/plain", body: "denied" }),
    );
  },
);

when("I enter {string} in the server URL field", async ({ page }, value: string) => {
  await page.getByLabel("Server URL").fill(value);
});

when(
  "I add a header {string} with value {string}",
  async ({ page }, name: string, value: string) => {
    await page.getByLabel("Header 1 name").fill(name);
    await page.getByLabel("Header 1 value").fill(value);
  },
);

then("the server status should report {string}", async ({ page }, message: string) => {
  await expect(page.getByText(message, { exact: false })).toBeVisible({ timeout: 5000 });
});
