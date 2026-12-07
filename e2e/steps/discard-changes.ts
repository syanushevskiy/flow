import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";
import { inViewMenu, viewMenuTrigger } from "../helpers/view-menu";

const { When: when, Then: then } = createBdd();

/**
 * Steps for the `discard-changes.feature` suite. The Discard confirmation
 * dialog renders into a portal at the iframe document root, so the dialog
 * buttons are matched at the iframe locator (not within the toolbar
 * scope) to avoid missing the portalled content.
 */

then("the {string} toolbar button should be visible", async ({ page }, name: string) => {
  const iframe = getEditorFrame(page);
  const toolbar = iframe.getByRole("toolbar");
  await expect(toolbar.getByRole("button", { name, exact: true })).toBeVisible({
    timeout: 5000,
  });
});

then("the editor should display the discard confirmation dialog", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expect(iframe.getByText("Discard all changes?")).toBeVisible({ timeout: 5000 });
  await expect(iframe.getByRole("button", { name: "Keep editing" })).toBeVisible();
  await expect(iframe.getByRole("button", { name: "Discard changes", exact: true })).toBeVisible();
});

when("I confirm the discard with {string}", async ({ page }, label: string) => {
  const iframe = getEditorFrame(page);
  await iframe.getByRole("button", { name: label, exact: true }).click();
});

when("I press Escape", async ({ page }) => {
  await page.keyboard.press("Escape");
});

then("the editor should warn about unsaved edit-mode work", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expect(iframe.getByTestId("discard-edit-mode-warning")).toBeVisible({ timeout: 5000 });
});

// Canvas buttons live on the React Flow canvas, not in the editor toolbar:
// on the canvas itself (Zoom in, Fit view, …) or inside its View options
// menu (Vertical layout, Orthogonal, Dark, …). A button not on the canvas
// is pressed in the menu, which is opened for it and closed again after.
when("I click the {string} button in the editor canvas", async ({ page }, name: string) => {
  const iframe = getEditorFrame(page);
  await expect(viewMenuTrigger(page)).toBeVisible();
  const onCanvas = iframe.getByRole("button", { name, exact: true });
  if (await onCanvas.isVisible()) {
    await onCanvas.click();
    return;
  }
  await inViewMenu(page, (menu) => menu.getByRole("button", { name, exact: true }).click());
});

then("the {string} layout button should be active", async ({ page }, label: string) => {
  await inViewMenu(page, async (menu) => {
    const button = menu.getByRole("button", { name: `${label} layout`, exact: true });
    await expect(button).toHaveAttribute("aria-pressed", "true", { timeout: 5000 });
  });
});
