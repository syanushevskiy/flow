import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Then: then } = createBdd();

/**
 * Steps used by the `mode-buttons.feature` and `flow-data-kinds.feature`
 * suites. They target the flow-node footer buttons rendered inside the
 * editor iframe.
 */

then("every node should show a {string} button", async ({ page }, name: string) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const nodes = iframe.locator(".react-flow__node");
  // Wait for the flow to render at least one node before asserting.
  await expect(nodes.first()).toBeVisible({ timeout: 10000 });
  const nodeCount = await nodes.count();
  expect(nodeCount).toBeGreaterThan(0);

  const buttons = iframe.locator(`.react-flow__node button[aria-label="${name}"]`);
  await expect(buttons).toHaveCount(nodeCount, { timeout: 5000 });
});

then("no node should show a {string} button", async ({ page }, name: string) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const nodes = iframe.locator(".react-flow__node");
  await expect(nodes.first()).toBeVisible({ timeout: 10000 });

  const buttons = iframe.locator(`.react-flow__node button[aria-label="${name}"]`);
  await expect(buttons).toHaveCount(0, { timeout: 5000 });
});

then("the editor viewport transform should not be the identity transform", async ({ page }) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const viewport = iframe.locator(".react-flow__viewport");
  await expect(viewport).toBeVisible({ timeout: 10000 });

  // React Flow writes the viewport as an inline `transform` style, e.g.
  // `translate(100px, 50px) scale(0.8)`. The identity transform for a
  // freshly initialised flow is `translate(0px, 0px) scale(1)`, so any
  // non-default viewport should produce a different transform string.
  const transform = await viewport.evaluate((el) => (el as HTMLElement).style.transform);
  expect(transform).toBeTruthy();
  expect(transform).not.toMatch(/^translate\(\s*0px\s*,\s*0px\s*\)\s*scale\(\s*1\s*\)$/);
});
