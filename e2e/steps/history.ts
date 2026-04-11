import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps shared by the `undo-redo.feature` suite. These target the Undo and
 * Redo buttons rendered inside the editor toolbar iframe and assert on
 * their disabled state, which is driven by the editor history store.
 */

then("the {string} toolbar button should be disabled", async ({ page }, name: string) => {
  const iframe = getEditorFrame(page);
  const button = iframe.getByRole("button", { name });
  await expect(button).toBeDisabled({ timeout: 5000 });
});

then("the {string} toolbar button should be enabled", async ({ page }, name: string) => {
  const iframe = getEditorFrame(page);
  const button = iframe.getByRole("button", { name });
  await expect(button).toBeEnabled({ timeout: 5000 });
});
