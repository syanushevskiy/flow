import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps for `appendix-tall-vertical.feature`. They assert that a tall
 * (overhanging) right-side appendix does not drag the outgoing edge or the
 * thought-bubble connector down into the overhang.
 */

// Bounding-box noise from React Flow's viewport transform + the edge's
// bezier start. Generous enough to absorb sub-pixel/zoom rounding but far
// below the ~90px the bug displaced things by.
const TOL_PX = 36;

async function nodeBox(page: Parameters<typeof getEditorFrame>[0], nodeId: string) {
  const iframe = getEditorFrame(page);
  const node = iframe.locator(`.react-flow__node[data-id="${nodeId}"]`).first();
  await node.waitFor({ state: "visible", timeout: 5000 });
  const box = await node.boundingBox();
  if (!box) throw new Error(`No bounding box for node "${nodeId}"`);
  return box;
}

then(
  "the appendix connector on node {string} should sit within the node body's height",
  async ({ page }, nodeId: string) => {
    const iframe = getEditorFrame(page);
    const node = iframe.locator(`.react-flow__node[data-id="${nodeId}"]`).first();
    const connector = node.locator('[data-testid="node-appendix-connector"]').first();
    await connector.waitFor({ state: "visible", timeout: 5000 });
    const body = await nodeBox(page, nodeId);
    const conn = await connector.boundingBox();
    if (!conn) throw new Error("No bounding box for connector");
    const connMidY = conn.y + conn.height / 2;
    // The connector's vertical centre must lie within the node body's span
    // (with tolerance) — i.e. anchored to the body, NOT the appendix centre,
    // which sits well below the body bottom when the appendix overhangs.
    expect(connMidY).toBeGreaterThanOrEqual(body.y - TOL_PX);
    expect(connMidY).toBeLessThanOrEqual(body.y + body.height + TOL_PX);
  },
);

then(
  "the edge {string} should start at the bottom of node {string}",
  async ({ page }, edgeId: string, nodeId: string) => {
    const iframe = getEditorFrame(page);
    const body = await nodeBox(page, nodeId);
    const edge = iframe.locator(`.react-flow__edge[data-id="${edgeId}"] path`).first();
    await edge.waitFor({ state: "attached", timeout: 5000 });
    const eb = await edge.boundingBox();
    if (!eb) throw new Error(`No bounding box for edge "${edgeId}"`);
    // The outgoing edge heads downward, so its top edge should coincide with
    // the node's bottom edge — not be pushed ~overhang pixels lower.
    expect(Math.abs(eb.y - (body.y + body.height))).toBeLessThanOrEqual(TOL_PX);
  },
);

then(
  "the edge {string} should stay left of the appendix on node {string}",
  async ({ page }, edgeId: string, nodeId: string) => {
    const iframe = getEditorFrame(page);
    const node = iframe.locator(`.react-flow__node[data-id="${nodeId}"]`).first();
    const appendix = node.locator(".node-appendix").first();
    await appendix.waitFor({ state: "visible", timeout: 5000 });
    const ap = await appendix.boundingBox();
    const edge = iframe.locator(`.react-flow__edge[data-id="${edgeId}"] path`).first();
    const eb = await edge.boundingBox();
    if (!ap || !eb) throw new Error("Missing bounding box");
    // The edge drops in the node's body column; it must not bulge right into
    // the appendix column (which is what the inflated-bbox routing did).
    expect(eb.x + eb.width).toBeLessThanOrEqual(ap.x + TOL_PX);
  },
);

then("the edge {string} should be visible", async ({ page }, edgeId: string) => {
  const iframe = getEditorFrame(page);
  // SVG `<path>` elements are unreliable with `toBeVisible` (zero-fill area),
  // so assert it's attached AND actually drawn (non-empty bounding box) —
  // the same robustness pattern the comet-particle steps use.
  const edge = iframe.locator(`.react-flow__edge[data-id="${edgeId}"] path`).first();
  await expect(edge).toBeAttached({ timeout: 5000 });
  const box = await edge.boundingBox();
  expect(box, `edge "${edgeId}" should be rendered with geometry`).not.toBeNull();
  expect((box?.width ?? 0) + (box?.height ?? 0)).toBeGreaterThan(0);
});
