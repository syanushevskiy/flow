import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps used by `editor-toolbar.feature` to exercise the canvas tool
 * toggles (Select / Pan) on the editor toolbar.
 */

then("the {string} toolbar button icon should be active", async ({ page }, name: string) => {
  const iframe = getEditorFrame(page);
  const toolbar = iframe.getByRole("toolbar");
  const button = toolbar.getByRole("button", { name, exact: true });
  // The toolbar marks the active tool by applying `text-primary` to the
  // lucide icon inside the button.
  await expect(button.locator("svg")).toHaveClass(/text-primary/, { timeout: 5000 });
});

then("the {string} toolbar button icon should not be active", async ({ page }, name: string) => {
  const iframe = getEditorFrame(page);
  const toolbar = iframe.getByRole("toolbar");
  const button = toolbar.getByRole("button", { name, exact: true });
  await expect(button.locator("svg")).not.toHaveClass(/text-primary/, { timeout: 5000 });
});
