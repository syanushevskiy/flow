import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `node-appendix-per-node.feature`. The per-node toggle button
 * carries a `data-testid="node-appendix-toggle-{nodeId}"` (set in
 * NodeAppendixToggle) so step locators don't depend on visual position.
 */

when("I click the per-node appendix toggle for node {string}", async ({ page }, nodeId: string) => {
  const iframe = getEditorFrame(page);
  await iframe.getByTestId(`node-appendix-toggle-${nodeId}`).click();
});

then("exactly {int} node appendix should be visible", async ({ page }, count: number) => {
  const iframe = getEditorFrame(page);
  await expect
    .poll(async () => iframe.locator(".node-appendix").count(), { timeout: 5000 })
    .toBe(count);
});

then("there should be at most {int} node appendices", async ({ page }, count: number) => {
  const iframe = getEditorFrame(page);
  await expect
    .poll(async () => iframe.locator(".node-appendix").count(), { timeout: 5000 })
    .toBeLessThanOrEqual(count);
});

then(
  "the editor should render an appendix row labelled {string}",
  async ({ page }, label: string) => {
    const iframe = getEditorFrame(page);
    // The label renders inside a <dt> within the NodeAppendix container.
    await expect(iframe.locator(".node-appendix dt", { hasText: label }).first()).toBeVisible({
      timeout: 5000,
    });
  },
);

then("the editor should render a pre-formatted appendix value", async ({ page }) => {
  const iframe = getEditorFrame(page);
  // NodeAppendixList puts `whitespace-pre-wrap` + `font-mono` on `type: "pre"` rows.
  await expect(iframe.locator(".node-appendix .whitespace-pre-wrap").first()).toBeVisible({
    timeout: 5000,
  });
});
