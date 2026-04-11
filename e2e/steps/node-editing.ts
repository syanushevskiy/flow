import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps used by `node-editing.feature` to exercise inline title editing.
 * The editor renders the title input with aria-label "Edit title" when
 * the node is in edit mode and the title has been double-clicked.
 *
 * Per-test state (like the "remembered" title used to assert Escape
 * cancels an edit) is keyed on the Page instance because playwright-bdd
 * provides a fresh page per scenario.
 */

const rememberedTitles = new WeakMap<Page, string>();

function getTitleInput(page: Page) {
  return getEditorFrame(page).getByLabel("Edit title");
}

when("I type {string} into the title input and press Enter", async ({ page }, value: string) => {
  const input = getTitleInput(page);
  await input.fill(value);
  await input.press("Enter");
});

when("I type {string} into the title input and press Escape", async ({ page }, value: string) => {
  const input = getTitleInput(page);
  await input.fill(value);
  await input.press("Escape");
});

when("I type {string} into the title input and blur it", async ({ page }, value: string) => {
  const input = getTitleInput(page);
  await input.fill(value);
  // Click the React Flow pane to blur without triggering another
  // title edit (avoids clicking a node or the title itself).
  await getEditorFrame(page).locator(".react-flow__pane").click({ force: true });
});

when("I remember the title of the first node", async ({ page }) => {
  const firstNode = getEditorFrame(page).locator(".react-flow__node").first();
  const title = firstNode.locator(".text-sm.font-bold").first();
  const value = (await title.textContent())?.trim() ?? "";
  rememberedTitles.set(page, value);
});

then("the editable title input should disappear", async ({ page }) => {
  await expect(getTitleInput(page)).toHaveCount(0, { timeout: 5000 });
});

then("the editable title input should not be visible", async ({ page }) => {
  await expect(getTitleInput(page)).toHaveCount(0, { timeout: 5000 });
});

then("the first node should display the title {string}", async ({ page }, expected: string) => {
  const firstNode = getEditorFrame(page).locator(".react-flow__node").first();
  await expect(firstNode.locator(".text-sm.font-bold").first()).toHaveText(expected, {
    timeout: 5000,
  });
});

then("the first node should display the remembered title", async ({ page }) => {
  const expected = rememberedTitles.get(page);
  expect(expected, "remembered title must be set by a prior step").toBeTruthy();
  const firstNode = getEditorFrame(page).locator(".react-flow__node").first();
  await expect(firstNode.locator(".text-sm.font-bold").first()).toHaveText(expected!, {
    timeout: 5000,
  });
});
