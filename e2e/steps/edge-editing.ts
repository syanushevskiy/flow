import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `edge-editing.feature`. An edge label renders as an
 * `EdgeLabelRenderer` overlay carrying `data-testid="edge-label"`; in edit
 * mode the properties form is the popover anchored at the edge
 * (`data-testid="properties-popover"`, `role="dialog"`), which surfaces the
 * editable label as a row with `data-source="edge:label"` and an input
 * labelled "Value". The form's Save button lives inside that popover —
 * distinct from the toolbar Save (which sits in `role="toolbar"`).
 */

const labelRow = (page: import("@playwright/test").Page) =>
  getEditorFrame(page).locator('[data-source="edge:label"]');

when("I select the first edge", async ({ page }) => {
  // The example's edges are near-horizontal, so the interaction path's
  // bounding box is ~zero-height; Playwright's element-click can't scroll
  // such a box into view ("outside of the viewport"). Read its screen box
  // and click the midpoint with the mouse — that point lands on the 20px
  // stroke, so React Flow selects the edge.
  const interaction = getEditorFrame(page).locator(".react-flow__edge-interaction").first();
  const box = await interaction.boundingBox();
  if (!box) throw new Error("Edge interaction path not found");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
});

when("I set the edge Label field to {string}", async ({ page }, value: string) => {
  await labelRow(page).getByLabel("Value").fill(value);
});

when("I save the edge properties", async ({ page }) => {
  const form = getEditorFrame(page).getByTestId("properties-popover");
  // Scope to the popover so we hit the form's Save, not the toolbar's.
  await form.getByRole("button", { name: "Save", exact: true }).click();
  // Saving closes the form.
  await expect(form).toHaveCount(0, { timeout: 5000 });
});

when("I close the properties panel", async ({ page }) => {
  // Esc closes the properties form (popover in edit mode, drawer in display
  // mode) and clears the selection.
  await getEditorFrame(page).getByRole("dialog").press("Escape");
  await expect(getEditorFrame(page).getByRole("dialog")).toHaveCount(0, { timeout: 5000 });
});

then("I should see an editable edge {string} field", async ({ page }, fieldLabel: string) => {
  const row = labelRow(page);
  await expect(row).toBeVisible({ timeout: 5000 });
  await expect(row.getByText(fieldLabel, { exact: true })).toBeVisible();
  await expect(row.getByLabel("Value")).toBeEnabled();
});

then("the edge {string} field should not be visible", async ({ page }, _fieldLabel: string) => {
  await expect(labelRow(page)).toHaveCount(0, { timeout: 5000 });
});

then("the canvas should show an edge label {string}", async ({ page }, value: string) => {
  const label = getEditorFrame(page).locator('[data-testid="edge-label"]', { hasText: value });
  await expect(label).toBeVisible({ timeout: 10000 });
});
