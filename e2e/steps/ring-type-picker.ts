import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import type { Page } from "@playwright/test";
import { getEditorFrame } from "../helpers/iframe";
import { inViewMenu } from "../helpers/view-menu";

const { When: when, Then: then } = createBdd();

/**
 * Steps for the ring-type picker in the View options menu ("Status
 * rings"): a group named "Ring type" of two toggle buttons, `Outer` and
 * `Inset`, the current one pressed. Flipping it triggers a re-layout and
 * changes the offset at which the status-ring SVG is positioned relative
 * to the node body.
 *
 *  - Outer ring: SVG style includes `top: -22px; left: -22px`
 *    (RING_GAP + RING_STROKE).
 *  - Inset ring: SVG style includes `top: -1px; left: -1px`
 *    (RING_STROKE / 2).
 */

/** `"outer"` → `"Outer"` — the option's visible name. */
const optionName = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
// Scope strictly to status-ring SVGs — nodes can also contain decorative
// SVGs (Lucide icons on `subflow` nodes, status badges, …) that don't
// carry an inline `top:` style. `data-status-ring` is stamped on the
// `StatusRing` `<svg>` precisely for this kind of test selector.
const STATUS_RING_SVG = ".react-flow__node svg[data-status-ring]";

async function waitForRingSvg(page: Page) {
  const iframe = getEditorFrame(page);
  await expect(iframe.locator(STATUS_RING_SVG).first()).toBeVisible({ timeout: 10000 });
  return iframe;
}

when(/^I choose "(outer|inset)" in the ring-type picker$/, async ({ page }, value: string) => {
  await waitForRingSvg(page);
  await inViewMenu(page, async (menu) => {
    const picker = menu.getByRole("group", { name: "Ring type", exact: true });
    await picker.getByRole("button", { name: optionName(value), exact: true }).click();
  });
  // No fixed settle: ELK re-runs on the next frame and every downstream
  // assertion (picker value, ring offset) auto-retries until the new
  // layout lands, so gating here on wall-clock would only add slack.
});

then(/^the ring-type picker shows "(outer|inset)"$/, async ({ page }, expected: string) => {
  await inViewMenu(page, async (menu) => {
    const picker = menu.getByRole("group", { name: "Ring type", exact: true });
    await expect(picker.getByRole("button", { pressed: true })).toHaveText(optionName(expected), {
      timeout: 5000,
    });
  });
});

then("the status rings should stand clear of their nodes", async ({ page }) => {
  const iframe = await waitForRingSvg(page);
  const svgs = iframe.locator(STATUS_RING_SVG);
  const count = await svgs.count();
  expect(count).toBeGreaterThan(0);

  // Outer rings are offset by RING_GAP + RING_STROKE (22px) from the node body.
  // Sample the first few to keep the test fast.
  const sampleSize = Math.min(count, 3);
  for (let i = 0; i < sampleSize; i++) {
    const style = await svgs.nth(i).getAttribute("style");
    const topMatch = style?.match(/top:\s*(-?[\d.]+)px/);
    expect(topMatch).not.toBeNull();
    expect(parseFloat(topMatch![1])).toBeLessThanOrEqual(-10);
  }
});

then("the status rings should lie on the edges of their nodes", async ({ page }) => {
  const iframe = await waitForRingSvg(page);
  const svgs = iframe.locator(STATUS_RING_SVG);
  const count = await svgs.count();
  expect(count).toBeGreaterThan(0);

  const sampleSize = Math.min(count, 3);
  for (let i = 0; i < sampleSize; i++) {
    const style = await svgs.nth(i).getAttribute("style");
    const topMatch = style?.match(/top:\s*(-?[\d.]+)px/);
    expect(topMatch).not.toBeNull();
    // Inset offset is RING_STROKE / 2 — within 2px of the node edge.
    expect(parseFloat(topMatch![1])).toBeGreaterThanOrEqual(-2);
  }
});
