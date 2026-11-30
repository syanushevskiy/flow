import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { When: when, Then: then } = createBdd();

when("I click the {string} button in the editor toolbar", async ({ page }, name: string) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  // Scope to the editor toolbar region so we don't accidentally hit
  // React Flow's built-in controls (which have similarly named zoom buttons).
  const toolbar = iframe.getByRole("toolbar");
  await toolbar.getByRole("button", { name, exact: true }).click();
});

// Scoped to the toolbar: the edit-mode properties popover has a "Save" too.
then("the editor should be in edit mode", async ({ page }) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  await expect(iframe.getByRole("toolbar").getByRole("button", { name: "Save" })).toBeVisible({
    timeout: 5000,
  });
});

then("the editor should not be in edit mode", async ({ page }) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  await expect(iframe.getByRole("toolbar").getByRole("button", { name: "Save" })).not.toBeVisible();
});
