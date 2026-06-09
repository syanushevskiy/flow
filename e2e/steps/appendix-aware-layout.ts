import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame, waitForLayoutSettled } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `appendix-aware-layout.feature` (Option D — pre-reserved
 * space). We sample a downstream descendant ("auth" in the Complex
 * Workflow); the toggle should *not* change its position because the
 * layout was already computed with appendix-aware bounds.
 */

const APPENDIX_DEMO_NODE_ID = "auth";
const beforeByPage = new WeakMap<object, Map<string, string>>();

function pageBucket(page: object): Map<string, string> {
  const existing = beforeByPage.get(page);
  if (existing) return existing;
  const fresh = new Map<string, string>();
  beforeByPage.set(page, fresh);
  return fresh;
}

async function readNodeTransform(page: object, nodeId: string): Promise<string> {
  const iframe = getEditorFrame(page as Parameters<typeof getEditorFrame>[0]);
  return iframe
    .locator(`.react-flow__node[data-id="${nodeId}"]`)
    .first()
    .evaluate((el) => (el as HTMLElement).style.transform);
}

when(
  "I capture the position of the appendix demo node as {string}",
  async ({ page }, key: string) => {
    // Wait for the initial auto-layout to fully commit before sampling —
    // otherwise the captured "before" reflects a pre-ELK position and the
    // assertion later sees the post-ELK position as a "change".
    await waitForLayoutSettled(page);
    const transform = await readNodeTransform(page, APPENDIX_DEMO_NODE_ID);
    pageBucket(page).set(`appendix-node:${key}`, transform);
  },
);

then(
  "the position of the appendix demo node should equal {string}",
  async ({ page }, key: string) => {
    const before = pageBucket(page).get(`appendix-node:${key}`) ?? "";
    // Toggling appendix visibility is purely presentational, so no layout
    // pass should fire. If a stray re-layout *did* fire, the click handler
    // flips `data-layout-pending` to "true" synchronously, so this wait
    // blocks until it settles and we'd read (and fail on) the moved
    // position rather than racing past it.
    await waitForLayoutSettled(page);
    expect(await readNodeTransform(page, APPENDIX_DEMO_NODE_ID)).toBe(before);
  },
);
