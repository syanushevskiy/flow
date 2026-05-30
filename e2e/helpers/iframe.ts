import { expect } from "@playwright/test";
import type { Page, FrameLocator, Locator } from "@playwright/test";

/**
 * Shared helpers for interacting with the Flow Editor iframe from step
 * definitions. Keeps the iframe title selector in one place so feature
 * files stay readable and refactor-safe.
 */
export const EDITOR_FRAME_SELECTOR = "iframe[title='Flow Editor']";

export function getEditorFrame(page: Page): FrameLocator {
  return page.frameLocator(EDITOR_FRAME_SELECTOR);
}

export function getNodes(page: Page): Locator {
  return getEditorFrame(page).locator(".react-flow__node");
}

export function getEdges(page: Page): Locator {
  return getEditorFrame(page).locator(".react-flow__edge");
}

/**
 * Event-based barrier for a flow load. The playground flips its
 * "Loading flow…" status indicator on the leading edge of a Send /
 * subflow round trip and clears it only when the iframe acknowledges
 * with `FLOW_DATA_LOADED`. Waiting for that indicator to settle hidden
 * gates the next step on the host's own load event rather than on a
 * guessed delay — `toBeHidden` returns the instant the load completes,
 * so it costs nothing on fast machines and absorbs the slack on slow
 * ones. Already-hidden (load finished, or nothing in flight) passes
 * immediately.
 */
export async function waitForFlowLoaded(page: Page): Promise<void> {
  await expect(page.getByText("Loading flow…")).toBeHidden();
}

/**
 * Reads the JSON blob rendered in the playground's "Last event" panel.
 * The panel renders as `Last event: { ... }`, so we strip the prefix and
 * parse the remainder. Returns null if no event has been emitted yet.
 */
export async function readLastEvent(page: Page): Promise<{
  type: string;
  payload: unknown;
} | null> {
  const panel = page.locator("pre", { hasText: "Last event:" }).first();
  if ((await panel.count()) === 0) {
    return null;
  }
  const text = (await panel.textContent()) ?? "";
  const jsonStart = text.indexOf("{");
  if (jsonStart === -1) return null;
  try {
    return JSON.parse(text.slice(jsonStart));
  } catch {
    return null;
  }
}
