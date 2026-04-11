import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps used by `node-selection.feature` to exercise React Flow's
 * selection state. React Flow marks the selected node by adding a
 * `selected` class to `.react-flow__node`, so we assert on the count
 * of `.react-flow__node.selected` rather than on the sidebar (which
 * currently does not mirror React Flow's selection).
 */

when("I click the first node", async ({ page }) => {
  const firstNode = getEditorFrame(page).locator(".react-flow__node").first();
  await firstNode.click();
});

when("I click the second node", async ({ page }) => {
  const secondNode = getEditorFrame(page).locator(".react-flow__node").nth(1);
  await secondNode.click();
});

when("I click the React Flow pane", async ({ page }) => {
  // The pane sits under several sibling layers, so a bare `click` can be
  // intercepted. React Flow listens for pointerdown/pointerup on the pane
  // to clear selection; dispatching those directly is the most reliable
  // way to emulate a user click on empty canvas.
  const pane = getEditorFrame(page).locator(".react-flow__pane");
  await pane.dispatchEvent("pointerdown");
  await pane.dispatchEvent("pointerup");
  await pane.dispatchEvent("click");
});

then("no node should be selected in the editor", async ({ page }) => {
  const selected = getEditorFrame(page).locator(".react-flow__node.selected");
  await expect(selected).toHaveCount(0, { timeout: 5000 });
});

then("exactly {int} node should be selected in the editor", async ({ page }, count: number) => {
  const selected = getEditorFrame(page).locator(".react-flow__node.selected");
  await expect(selected).toHaveCount(count, { timeout: 5000 });
});
