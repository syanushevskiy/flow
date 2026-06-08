import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `edge-data.feature`. Edge labels render as an
 * `EdgeLabelRenderer` overlay (`data-testid="edge-label"`) that is now
 * clickable (selects the owning edge). Edge `data` is surfaced in the
 * Properties panel as `property-row`s; the row whose label matches the
 * property name holds an input labelled "Value".
 */

const propertyRowByLabel = (page: import("@playwright/test").Page, label: string) =>
  getEditorFrame(page)
    .getByRole("dialog")
    .locator('[data-testid="property-row"]')
    .filter({ hasText: label });

when("I click the edge label {string}", async ({ page }, text: string) => {
  await getEditorFrame(page).locator('[data-testid="edge-label"]', { hasText: text }).click();
});

when(
  "I set the edge property {string} to {string}",
  async ({ page }, label: string, value: string) => {
    await propertyRowByLabel(page, label).getByLabel("Value").fill(value);
  },
);

then("I should see the edge property {string}", async ({ page }, label: string) => {
  await expect(propertyRowByLabel(page, label)).toBeVisible({ timeout: 5000 });
});

then(
  "the edge {string} field should show {string}",
  async ({ page }, label: string, value: string) => {
    await expect(propertyRowByLabel(page, label).getByLabel("Value")).toHaveValue(value, {
      timeout: 5000,
    });
  },
);

then("the properties drawer should be open", async ({ page }) => {
  await expect(getEditorFrame(page).getByRole("dialog")).toBeVisible({ timeout: 5000 });
});
