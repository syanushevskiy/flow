import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps for `appendix-side-alignment.feature`. The vertical layout puts
 * the appendix on the right; its container is absolutely positioned with
 * `top-0` so its top edge matches the node's top edge (not the bottom).
 */

// Bounding-box noise: node has a 1px border + React Flow's viewport
// transform can introduce sub-pixel rounding under non-unity zoom. 8px
// is the lowest band where the assertion is stable AND a regression to
// "flowing to the bottom of the node" (off by ~80px in the demo) would
// still trip the threshold.
const ALIGNMENT_TOLERANCE_PX = 8;

async function nodeAndAppendixBoxes(
  page: object,
  nodeId: string,
): Promise<{ nodeTop: number; appendixTop: number }> {
  const iframe = getEditorFrame(page as Parameters<typeof getEditorFrame>[0]);
  // Gate on the direction-change re-layout settling — ELK runs in a Web
  // Worker, so the vertical re-layout finishes asynchronously.
  await expect(iframe.locator('[data-layout-pending="false"]').first()).toBeAttached({
    timeout: 10000,
  });
  const nodeLocator = iframe.locator(`.react-flow__node[data-id="${nodeId}"]`).first();
  await nodeLocator.locator(".node-appendix").first().waitFor({ state: "visible", timeout: 5000 });
  // Read both rects in ONE synchronous DOM pass: fitView animates the
  // viewport after layout settles, so two separate boundingBox() calls would
  // sample different animation frames (different transforms) and desync the
  // tops. A single getBoundingClientRect pair is measured under one transform.
  const tops = await nodeLocator.evaluate((nodeEl) => {
    const ap = nodeEl.querySelector(".node-appendix");
    return {
      nodeTop: nodeEl.getBoundingClientRect().top,
      appendixTop: ap ? (ap as HTMLElement).getBoundingClientRect().top : null,
    };
  });
  if (tops.appendixTop === null) {
    throw new Error(`Could not read bounding boxes for node "${nodeId}"`);
  }
  return { nodeTop: tops.nodeTop, appendixTop: tops.appendixTop };
}

then(
  "the appendix on node {string} should top-align with its node",
  async ({ page }, nodeId: string) => {
    const { nodeTop, appendixTop } = await nodeAndAppendixBoxes(page, nodeId);
    // Allow a few px of sub-pixel rounding noise from React Flow's viewport
    // transform — but anything beyond that means the appendix is hanging
    // off the bottom of the node instead of starting at its top.
    expect(Math.abs(appendixTop - nodeTop)).toBeLessThanOrEqual(ALIGNMENT_TOLERANCE_PX);
  },
);

then(
  "the appendix on node {string} should not start below the node",
  async ({ page }, nodeId: string) => {
    const { nodeTop, appendixTop } = await nodeAndAppendixBoxes(page, nodeId);
    // The regression we're guarding against: side appendices flowing to the
    // bottom of the node (because no explicit `top` was set on the absolute
    // element). The appendix top should never be more than a hair below the
    // node top.
    expect(appendixTop - nodeTop).toBeLessThanOrEqual(ALIGNMENT_TOLERANCE_PX);
  },
);
