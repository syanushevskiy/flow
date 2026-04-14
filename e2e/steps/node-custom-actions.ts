import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps used by `node-custom-actions.feature` to exercise the structured
 * FlowNodeAction rendering (single button, pair, and overflow dropdown)
 * and the NODE_ACTION_CLICK event emission.
 */

// ── Per-node button assertions ──────────────────────────────────────────────

then(
  "node {int} should show a/an {string} button",
  async ({ page }, index: number, name: string) => {
    const iframe = getEditorFrame(page);
    const node = iframe.locator(".react-flow__node").nth(index - 1);
    await expect(node.locator(`button[aria-label="${name}"]`)).toBeVisible({ timeout: 5000 });
  },
);

then(
  "node {int} should not show a/an {string} button",
  async ({ page }, index: number, name: string) => {
    const iframe = getEditorFrame(page);
    const node = iframe.locator(".react-flow__node").nth(index - 1);
    await expect(node.locator(`button[aria-label="${name}"]`)).toHaveCount(0, { timeout: 5000 });
  },
);

// ── Per-node button click ───────────────────────────────────────────────────

when("I click the {string} button on node {int}", async ({ page }, name: string, index: number) => {
  const iframe = getEditorFrame(page);
  const node = iframe.locator(".react-flow__node").nth(index - 1);
  await node.locator(`button[aria-label="${name}"]`).click();
});

// ── Actions dropdown ────────────────────────────────────────────────────────

then("the actions dropdown should be visible", async ({ page }) => {
  const iframe = getEditorFrame(page);
  // The dropdown is an absolutely positioned div with the popover background
  const dropdown = iframe.locator(".react-flow__node .absolute.bg-popover");
  await expect(dropdown).toBeVisible({ timeout: 5000 });
});

then("the actions dropdown should not be visible", async ({ page }) => {
  const iframe = getEditorFrame(page);
  const dropdown = iframe.locator(".react-flow__node .absolute.bg-popover");
  await expect(dropdown).toHaveCount(0, { timeout: 5000 });
});

then("the actions dropdown should contain {string}", async ({ page }, label: string) => {
  const iframe = getEditorFrame(page);
  const dropdown = iframe.locator(".react-flow__node .absolute.bg-popover");
  await expect(dropdown.locator(`button[aria-label="${label}"]`)).toBeVisible({ timeout: 5000 });
});

when("I click {string} in the actions dropdown", async ({ page }, label: string) => {
  const iframe = getEditorFrame(page);
  const dropdown = iframe.locator(".react-flow__node .absolute.bg-popover");
  await dropdown.locator(`button[aria-label="${label}"]`).click();
});

// ── Event payload assertions ────────────────────────────────────────────────

then(
  "the last event payload should include actionId {string}",
  async ({ page }, actionId: string) => {
    const panel = page.locator("pre", { hasText: "Last event:" }).first();
    await expect(panel).toContainText(`"actionId": "${actionId}"`, { timeout: 5000 });
  },
);
