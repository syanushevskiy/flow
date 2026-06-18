import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame, getNodes } from "../helpers/iframe";

const { Given: given, Then: then } = createBdd();

/**
 * Per-page (per-scenario) collected `console.warn` texts. A WeakMap keyed by
 * the Playwright `page` keeps scenarios isolated — each scenario gets its own
 * page, so there's no cross-talk between parallel runs.
 *
 * `page.on("console")` surfaces messages from the editor iframe too (the
 * editor is where `setFlowData` logs the dangling-edge warning), so this is
 * the host-side window into what the user would see in their devtools.
 */
const consoleWarnings = new WeakMap<Page, string[]>();

given("I am recording console messages", async ({ page }) => {
  const warnings: string[] = [];
  consoleWarnings.set(page, warnings);
  page.on("console", (msg) => {
    if (msg.type() === "warning") warnings.push(msg.text());
  });
});

then("the node titled {string} should be visible", async ({ page }, title: string) => {
  const node = getEditorFrame(page).locator(".react-flow__node", { hasText: title });
  await expect(node).toBeVisible({ timeout: 10000 });
});

then("every node should render with the regular node chrome", async ({ page }) => {
  const nodes = getNodes(page);
  const count = await nodes.count();
  expect(count).toBeGreaterThan(0);
  // The custom flow nodes (including the regular-node fallback that unknown
  // types resolve to) render a NodePrimitive root carrying `data-variant`;
  // the regular variant is `"default"`. React Flow's bare default node has
  // no such attribute, so this count falling short of the node count means a
  // node leaked through to the unstyled fallback box.
  const regularChrome = getEditorFrame(page).locator('.react-flow__node [data-variant="default"]');
  await expect(regularChrome).toHaveCount(count, { timeout: 10000 });
});

then("a console warning containing {string} should be logged", async ({ page }, text: string) => {
  const warnings = consoleWarnings.get(page) ?? [];
  await expect.poll(() => warnings.some((w) => w.includes(text)), { timeout: 10000 }).toBe(true);
});
