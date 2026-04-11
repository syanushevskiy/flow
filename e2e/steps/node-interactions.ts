import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { When: when, Then: then } = createBdd();

when("I click the close button on the first node", async ({ page }) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const firstNode = iframe.locator(".react-flow__node").first();
  await firstNode.locator("button[aria-label='Close node']").click();
});

then("the editor should display {int} edge(s)", async ({ page }, count: number) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const edges = iframe.locator(".react-flow__edge");
  await expect(edges).toHaveCount(count, { timeout: 10000 });
});

then("the editor should have at least {int} edge(s)", async ({ page }, minCount: number) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const edges = iframe.locator(".react-flow__edge");
  await expect(edges.first()).toBeVisible({ timeout: 10000 });
  const count = await edges.count();
  expect(count).toBeGreaterThanOrEqual(minCount);
});

when("I double-click the title of the first node", async ({ page }) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const firstNode = iframe.locator(".react-flow__node").first();
  const title = firstNode.locator(".text-sm.font-bold").first();
  // React Flow sets up a mousedown drag handler on the node, which can
  // swallow Playwright's synthetic dblclick. Dispatching the DOM event
  // directly triggers the React onDoubleClick handler reliably.
  await title.dispatchEvent("dblclick");
});

then("I should see an editable title input", async ({ page }) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const input = iframe.locator(".react-flow__node input.text-sm.font-bold");
  await expect(input).toBeVisible({ timeout: 5000 });
});
