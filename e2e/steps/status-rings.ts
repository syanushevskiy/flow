import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps used by `status-rings.feature` to assert on the status tag text
 * ("Completed", "Attempted", "Failed") and on the exact number of SVG
 * status rings rendered inside the editor.
 */

then(
  "I should see at least {int} node(s) with {string} text in the editor",
  async ({ page }, minCount: number, text: string) => {
    const iframe = getEditorFrame(page);
    const matches = iframe.locator(".react-flow__node", { hasText: text });
    // Wait for the editor to settle before counting.
    await expect(iframe.locator(".react-flow__node").first()).toBeVisible({
      timeout: 10000,
    });
    const count = await matches.count();
    expect(count).toBeGreaterThanOrEqual(minCount);
  },
);

then("the editor should have {int} status rings", async ({ page }, expected: number) => {
  const iframe = getEditorFrame(page);
  // Status rings are rendered as SVG rect elements inside a node.
  // Wait for the flow to be visible first so we don't race the loader.
  await expect(iframe.locator(".react-flow__node").first()).toBeVisible({
    timeout: 10000,
  });
  const rings = iframe.locator(".react-flow__node svg rect");
  await expect(rings).toHaveCount(expected, { timeout: 5000 });
});
