import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps for `appendix-vertical-width.feature`. In vertical layout the
 * appendix is a `.node-appendix` div nested in the node but absolutely
 * positioned to its right; it sizes to content between 1× and 3× the node
 * width (`min-w-full w-max max-w-[300%]`, matched by the ELK reservation
 * in `estimateAppendixWidth`). Since it's `position: absolute`, the node's
 * own `offsetWidth` stays the node-body width — so the ratio of appendix
 * width to node width is the thing under test.
 */

async function appendixToNodeWidthRatio(
  page: Parameters<typeof getEditorFrame>[0],
  nodeId: string,
): Promise<number> {
  const iframe = getEditorFrame(page);
  const node = iframe.locator(`.react-flow__node[data-id="${nodeId}"]`).first();
  const appendix = node.locator(".node-appendix").first();
  await appendix.waitFor({ state: "visible", timeout: 5000 });
  const nodeWidth = await node.evaluate((el) => (el as HTMLElement).offsetWidth);
  const appendixWidth = await appendix.evaluate((el) => (el as HTMLElement).offsetWidth);
  return appendixWidth / nodeWidth;
}

then(
  "the appendix on node {string} should be between {float} and {float} times its node width",
  async ({ page }, nodeId: string, min: number, max: number) => {
    // Poll the ratio until the appendix has rendered at its content width,
    // then pin both bounds. No fixed delay — the width is CSS-driven and
    // settles as soon as the appendix is visible.
    await expect
      .poll(() => appendixToNodeWidthRatio(page, nodeId), { timeout: 5000 })
      .toBeGreaterThanOrEqual(min);
    const ratio = await appendixToNodeWidthRatio(page, nodeId);
    expect(ratio, `appendix/node width ratio for "${nodeId}"`).toBeGreaterThanOrEqual(min);
    expect(ratio, `appendix/node width ratio for "${nodeId}"`).toBeLessThanOrEqual(max);
  },
);
