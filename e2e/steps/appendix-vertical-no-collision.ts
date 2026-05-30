import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Step for `appendix-vertical-no-collision.feature`. We work in **canvas
 * coordinates** (the untransformed React Flow space), not page coords —
 * page rectangles share React Flow's viewport zoom and pan, so comparing
 * them gives false collisions for off-screen nodes.
 *
 * Each `.react-flow__node` carries its canvas position in
 * `style.transform = "translate(Xpx, Ypx)"`. Width/height come from
 * `style.width` / `style.height` (set by RF after node measurement).
 * Appendix overlay is anchored to the node in canvas space via CSS:
 * `left-full top-0 w-full mx-1` ⇒ x = NODE_WIDTH + ~4px, y = 0.
 */

interface CanvasRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

const APPENDIX_SIDE_GAP_PX = 4; // mx-1 ≈ 4px in Tailwind
const OVERLAP_TOLERANCE_PX = 2;

function rectsOverlap(a: CanvasRect, b: CanvasRect, tol = OVERLAP_TOLERANCE_PX): boolean {
  return (
    a.x + a.width - tol > b.x &&
    b.x + b.width - tol > a.x &&
    a.y + a.height - tol > b.y &&
    b.y + b.height - tol > a.y
  );
}

async function readCanvasRects(page: Page): Promise<CanvasRect[]> {
  const iframe = getEditorFrame(page);
  return iframe.locator(".react-flow__renderer .react-flow__node").evaluateAll((nodes) => {
    function parseTranslate(s: string): [number, number] {
      const m = /translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px\s*\)/.exec(s);
      return m ? [parseFloat(m[1]), parseFloat(m[2])] : [0, 0];
    }
    return nodes.map((n) => {
      const el = n as HTMLElement;
      const [x, y] = parseTranslate(el.style.transform || "");
      const width = el.offsetWidth || 200;
      const height = el.offsetHeight || 80;
      return { id: el.getAttribute("data-id") ?? "", x, y, width, height };
    });
  });
}

const RING_CLEARANCE_PX = 22; // RING_GAP (20) + RING_STROKE (2) — keep in sync with status-ring.tsx

then(
  "the appendix on node {string} should not overlap its outer ring",
  async ({ page }: { page: Page }, nodeId: string) => {
    const iframe = getEditorFrame(page);
    // Gate on the direction-change re-layout actually settling, not just on
    // the (immediately-visible) appendix — ELK runs in a Web Worker, so the
    // vertical re-layout completes asynchronously.
    await expect(iframe.locator('[data-layout-pending="false"]').first()).toBeAttached({
      timeout: 10000,
    });
    await iframe
      .locator(`.react-flow__node[data-id="${nodeId}"] .node-appendix`)
      .first()
      .waitFor({ state: "visible", timeout: 5000 });

    const rects = await readCanvasRects(page);
    const node = rects.find((r) => r.id === nodeId);
    if (!node) throw new Error(`Node "${nodeId}" not found`);

    const appendixSize = await iframe
      .locator(`.react-flow__node[data-id="${nodeId}"] .node-appendix`)
      .first()
      .evaluate((el) => ({
        width: (el as HTMLElement).offsetWidth,
        height: (el as HTMLElement).offsetHeight,
      }));

    // Appendix rectangle in canvas coordinates. Width is the appendix's
    // own rendered width (1×–3× node width in vertical layout), not a
    // node-width assumption.
    const appendixRect: CanvasRect = {
      id: `${nodeId}.appendix`,
      x: node.x + node.width + 24, // mx-6 gap
      y: node.y,
      width: appendixSize.width,
      height: appendixSize.height,
    };

    // Outer-ring rectangle: node grown by RING_CLEARANCE on every side.
    const ringRect: CanvasRect = {
      id: `${nodeId}.ring`,
      x: node.x - RING_CLEARANCE_PX,
      y: node.y - RING_CLEARANCE_PX,
      width: node.width + RING_CLEARANCE_PX * 2,
      height: node.height + RING_CLEARANCE_PX * 2,
    };

    expect(
      rectsOverlap(appendixRect, ringRect),
      `Appendix of "${nodeId}" overlaps its own outer status ring`,
    ).toBe(false);
  },
);

then(
  "the appendix on node {string} should not overlap any other node",
  async ({ page }: { page: Page }, nodeId: string) => {
    const iframe = getEditorFrame(page);
    // Gate on the direction-change re-layout actually settling — ELK runs in
    // a Web Worker, so the vertical re-layout finishes asynchronously and the
    // (immediately-visible) appendix toggle isn't a reliable settle signal.
    await expect(iframe.locator('[data-layout-pending="false"]').first()).toBeAttached({
      timeout: 10000,
    });
    await iframe
      .locator(`.react-flow__node[data-id="${nodeId}"] .node-appendix`)
      .first()
      .waitFor({ state: "visible", timeout: 5000 });

    const rects = await readCanvasRects(page);
    const node = rects.find((r) => r.id === nodeId);
    if (!node) throw new Error(`Node "${nodeId}" not found in the canvas`);

    // Appendix is at canvas (node.x + node.width + gap, node.y). Read its
    // actual rendered width + height so the assertion reflects what users
    // see — the appendix sizes to content (1×–3× node width) in vertical
    // layout, so a node-width assumption would under-state the footprint.
    const appendixSize = await iframe
      .locator(`.react-flow__node[data-id="${nodeId}"] .node-appendix`)
      .first()
      .evaluate((el) => ({
        width: (el as HTMLElement).offsetWidth,
        height: (el as HTMLElement).offsetHeight,
      }));

    const appendixRect: CanvasRect = {
      id: `${nodeId}.appendix`,
      x: node.x + node.width + APPENDIX_SIDE_GAP_PX,
      y: node.y,
      width: appendixSize.width,
      height: appendixSize.height,
    };

    const overlapping = rects.filter((r) => r.id !== nodeId && rectsOverlap(appendixRect, r));
    expect(
      overlapping,
      `Appendix of "${nodeId}" overlaps other nodes: ${overlapping.map((n) => n.id).join(", ")}`,
    ).toEqual([]);
  },
);
