import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps for `node-appendix.feature`. The appendix is a `.node-appendix`
 * div rendered absolutely inside each BaseNode; the position-class on the
 * element reflects the auto-resolved side (Tailwind `top-full` for
 * bottom, `left-full` for right, etc.).
 */

then("no node appendix should be visible", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expect(iframe.locator(".node-appendix")).toHaveCount(0, { timeout: 5000 });
});

then("there should be at least {int} node appendices", async ({ page }, count: number) => {
  const iframe = getEditorFrame(page);
  await expect
    .poll(async () => iframe.locator(".node-appendix").count(), { timeout: 5000 })
    .toBeGreaterThanOrEqual(count);
});

then("node appendices should be positioned at the bottom", async ({ page }) => {
  const iframe = getEditorFrame(page);
  // Auto-resolved "bottom" applies the `top-full` Tailwind utility.
  await expect(iframe.locator(".node-appendix.top-full").first()).toBeVisible({ timeout: 5000 });
});

then("node appendices should be positioned at the right", async ({ page }) => {
  const iframe = getEditorFrame(page);
  // Auto-resolved "right" applies the `left-full` Tailwind utility.
  await expect(iframe.locator(".node-appendix.left-full").first()).toBeVisible({ timeout: 5000 });
});
