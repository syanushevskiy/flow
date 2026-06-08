import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `node-save-close.feature`. The node Title row in the Properties
 * drawer carries `data-source="top:title"` with an input labelled "Value";
 * the form's Save button lives inside the drawer (`role="dialog"`).
 */

when("I set the node Title field to {string}", async ({ page }, value: string) => {
  await getEditorFrame(page).locator('[data-source="top:title"]').getByLabel("Value").fill(value);
});

when("I save the node properties", async ({ page }) => {
  await getEditorFrame(page).getByRole("dialog").getByRole("button", { name: "Save" }).click();
});

// "the properties drawer should be open" is defined in edge-data.ts.

then("the properties drawer should be closed", async ({ page }) => {
  await expect(getEditorFrame(page).getByRole("dialog")).toHaveCount(0, { timeout: 5000 });
});
