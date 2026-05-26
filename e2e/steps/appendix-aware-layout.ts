import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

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

async function waitForStableTransform(
  page: object,
  nodeId: string,
  pollMs = 100,
  stableForMs = 250,
): Promise<string> {
  let last = "";
  let stableSince = 0;
  const start = Date.now();
  // 10s safety ceiling — ELK + setNodePositions + RF render typically
  // settles under 1s, but under heavy parallel test load (many browser
  // contexts each spinning up WAAPI comet animations) the initial
  // auto-layout race can stretch out. We just need to outlast it so
  // the captured "before" reflects the post-ELK position, not the
  // pre-layout one.
  while (Date.now() - start < 10000) {
    const current = await readNodeTransform(page, nodeId);
    if (current === last && current.length > 0) {
      if (Date.now() - stableSince >= stableForMs) return current;
    } else {
      last = current;
      stableSince = Date.now();
    }
    await (page as { waitForTimeout: (ms: number) => Promise<void> }).waitForTimeout(pollMs);
  }
  return last;
}

when(
  "I capture the position of the appendix demo node as {string}",
  async ({ page }, key: string) => {
    // Wait for the initial auto-layout to fully settle before sampling —
    // otherwise the captured "before" reflects pre-ELK positions and the
    // assertion later sees the post-ELK positions as a "change".
    const transform = await waitForStableTransform(page, APPENDIX_DEMO_NODE_ID);
    pageBucket(page).set(`appendix-node:${key}`, transform);
  },
);

then(
  "the position of the appendix demo node should equal {string}",
  async ({ page }, key: string) => {
    const before = pageBucket(page).get(`appendix-node:${key}`) ?? "";
    // Layout shouldn't restructure on visibility toggle. Give any stray
    // re-layout enough wall-clock time to fire (≥ one render cycle +
    // ELK's mocked latency), then assert the position is unchanged.
    await page.waitForTimeout(250);
    expect(await readNodeTransform(page, APPENDIX_DEMO_NODE_ID)).toBe(before);
  },
);
