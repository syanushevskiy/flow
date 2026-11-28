import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps specific to inset ring assertions. Verifies that inset-variant
 * nodes do not use `overflow: visible` on their inner NodePrimitive
 * element and that the ring SVG stays within — and symmetric on — the
 * node bounds.
 */

/** Ring `<svg>`s in the inset style — `StatusRing` stamps the variant on the element. */
const INSET_RING = '.react-flow__node svg[data-status-ring][data-ring-variant="inset"]';

/** Waits for the flow to render at least one inset ring and returns them all. */
async function insetRings(page: Page): Promise<Locator> {
  const rings = getEditorFrame(page).locator(INSET_RING);
  await expect(rings.first()).toBeVisible();
  return rings;
}

then("no inset ring node should have overflow visible", async ({ page }) => {
  const rings = await insetRings(page);
  // The ring's parent is the NodePrimitive element — the one that would
  // receive `overflow-visible` for an outer ring.
  const overflows = await rings.evaluateAll((svgs) =>
    svgs.map((svg) => (svg.parentElement as HTMLElement).style.overflow),
  );
  expect(overflows.length).toBeGreaterThan(0);
  for (const overflow of overflows) expect(overflow).not.toBe("visible");
});

then("each inset ring should not extend beyond its node", async ({ page }) => {
  const rings = await insetRings(page);
  // Outer rings are offset by -22px (RING_GAP + RING_STROKE); inset rings by
  // -1px (RING_STROKE / 2). Allow a pixel of rounding.
  const offsets = await rings.evaluateAll((svgs) =>
    svgs.map((svg) => {
      const { top, left } = (svg as SVGSVGElement).style;
      return { top: parseFloat(top), left: parseFloat(left) };
    }),
  );
  expect(offsets.length).toBeGreaterThan(0);
  for (const { top, left } of offsets) {
    expect(top).toBeGreaterThanOrEqual(-2);
    expect(left).toBeGreaterThanOrEqual(-2);
  }
});

then("each inset ring should cover its node's border on every side", async ({ page }) => {
  const rings = await insetRings(page);
  // How far the ring line's centre sits inside the node's outer edge, per
  // side, in screen px ÷ zoom. Symmetric means all four are the same.
  const insets = await rings.evaluateAll((svgs) =>
    svgs.map((svg) => {
      const viewport = document.querySelector(".react-flow__viewport");
      const zoom = viewport ? new DOMMatrixReadOnly(getComputedStyle(viewport).transform).a : 1;
      const node = svg.parentElement!.getBoundingClientRect();
      const ring = svg.querySelector("rect")!.getBoundingClientRect();
      return {
        left: (ring.left - node.left) / zoom,
        right: (node.right - ring.right) / zoom,
        top: (ring.top - node.top) / zoom,
        bottom: (node.bottom - ring.bottom) / zoom,
      };
    }),
  );
  expect(insets.length).toBeGreaterThan(0);
  for (const inset of insets) {
    for (const side of [inset.left, inset.right, inset.top, inset.bottom]) {
      // The 2px ring line is centred one pixel inside the node's edge.
      expect(side).toBeGreaterThan(0.5);
      expect(side).toBeLessThan(1.5);
    }
  }
});
