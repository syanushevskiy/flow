import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps specific to inset ring assertions. Verifies that inset-variant nodes
 * do not use `overflow: visible` on their inner NodePrimitive element and
 * that the SVG rings stay within the node bounds.
 */

then("no inset ring node should have overflow visible", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expect(iframe.locator(".react-flow__node").first()).toBeVisible({
    timeout: 10000,
  });

  // Inset nodes have class names containing "inset" on the React Flow wrapper.
  // The inner NodePrimitive div (first child) is the element that receives
  // the inline `style={{ overflow: "visible" }}` for outer rings.
  const insetNodes = iframe.locator('.react-flow__node[class*="inset"]');
  const count = await insetNodes.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i++) {
    const innerStyle = await insetNodes
      .nth(i)
      .locator("> div")
      .first()
      .evaluate((el) => el.style.overflow);
    // Inset nodes should NOT have overflow: visible set inline.
    // Outer ring nodes would have it set explicitly.
    expect(innerStyle).not.toBe("visible");
  }
});

then("each inset ring SVG should not extend beyond its node", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expect(iframe.locator(".react-flow__node").first()).toBeVisible({
    timeout: 10000,
  });

  const insetNodes = iframe.locator('.react-flow__node[class*="inset"]');
  const count = await insetNodes.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i++) {
    const svg = insetNodes.nth(i).locator("svg").first();
    const style = await svg.getAttribute("style");
    // Outer rings have style like "top: -22px; left: -22px".
    // Inset rings should have "top: -1px; left: -1px" (RING_STROKE / 2).
    // We verify offsets are no more negative than -2px (allowing minor rounding).
    const topMatch = style?.match(/top:\s*(-?[\d.]+)px/);
    const leftMatch = style?.match(/left:\s*(-?[\d.]+)px/);
    if (topMatch) {
      expect(parseFloat(topMatch[1])).toBeGreaterThanOrEqual(-2);
    }
    if (leftMatch) {
      expect(parseFloat(leftMatch[1])).toBeGreaterThanOrEqual(-2);
    }
  }
});
