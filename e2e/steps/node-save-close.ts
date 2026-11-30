import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when } = createBdd();

/**
 * Steps for `node-save-close.feature`. In edit mode the node's properties
 * form is the popover anchored next to the node
 * (`data-testid="properties-popover"`); its Title row carries
 * `data-source="top:title"` with an input labelled "Value". The popover's
 * Save is scoped to the popover — the editor toolbar has a Save of its own.
 */

when("I set the node Title field to {string}", async ({ page }, value: string) => {
  await getEditorFrame(page)
    .getByTestId("properties-popover")
    .locator('[data-source="top:title"]')
    .getByLabel("Value")
    .fill(value);
});

when("I save the node properties", async ({ page }) => {
  await getEditorFrame(page)
    .getByTestId("properties-popover")
    .getByRole("button", { name: "Save", exact: true })
    .click();
});
