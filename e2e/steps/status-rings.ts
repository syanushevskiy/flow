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

/** One per ring-bearing node: `StatusRing` stamps its `<svg>` with `data-status-ring`. */
const STATUS_RING = ".react-flow__node svg[data-status-ring]";

then("the editor should have {int} status rings", async ({ page }, expected: number) => {
  const iframe = getEditorFrame(page);
  // Wait for the flow to be visible first so we don't race the loader.
  await expect(iframe.locator(".react-flow__node").first()).toBeVisible();
  await expect(iframe.locator(STATUS_RING)).toHaveCount(expected);
});

then(
  "I should see {int} node(s) with {string} text in the editor",
  async ({ page }, count: number, text: string) => {
    const matches = getEditorFrame(page).locator(".react-flow__node", { hasText: text });
    await expect(matches).toHaveCount(count);
  },
);

then(
  "I should see at least {int} status ring(s) in the editor",
  async ({ page }, minCount: number) => {
    const rings = getEditorFrame(page).locator(STATUS_RING);
    await expect(rings.first()).toBeVisible();
    await expect.poll(() => rings.count()).toBeGreaterThanOrEqual(minCount);
  },
);
