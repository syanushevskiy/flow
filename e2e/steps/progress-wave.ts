import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Then: then } = createBdd();

then(
  "I should see {int} node(s) with {string} text in the editor",
  async ({ page }, count: number, text: string) => {
    const iframe = page.frameLocator("iframe[title='Flow Editor']");
    const matches = iframe.locator(".react-flow__node", { hasText: text });
    await expect(matches).toHaveCount(count, { timeout: 10000 });
  },
);

then(
  "I should see at least {int} status ring(s) in the editor",
  async ({ page }, minCount: number) => {
    const iframe = page.frameLocator("iframe[title='Flow Editor']");
    // Status rings are rendered as SVG rect elements inside the node
    const rings = iframe.locator(".react-flow__node svg rect");
    await expect(rings.first()).toBeVisible({ timeout: 10000 });
    const count = await rings.count();
    expect(count).toBeGreaterThanOrEqual(minCount);
  },
);

then(
  "I should see a progress wave with {int} animated segment(s) in the editor",
  async ({ page }, segmentCount: number) => {
    const iframe = page.frameLocator("iframe[title='Flow Editor']");
    // Each wave segment renders 2 circles with animateMotion (core dot + glow).
    // The animateMotion elements live inside the edges SVG area and are
    // created via dangerouslySetInnerHTML, so they're real DOM nodes.
    const motions = iframe.locator(".react-flow__edges animateMotion");
    await expect(motions.first()).toBeAttached({ timeout: 10000 });
    const count = await motions.count();
    // Each segment has head + glow + N tail particles, each with 1 animateMotion.
    // At minimum 2 per segment (head + glow); verify we have at least that many.
    expect(count).toBeGreaterThanOrEqual(segmentCount * 2);
  },
);
