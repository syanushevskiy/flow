import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { getEditorFrame } from "./iframe";

/**
 * The canvas's View options menu: a "View" button in the canvas's
 * top-right corner that opens a popover holding every layout / appearance
 * / animation setting (direction, node spacing, edge routing, theme,
 * status rings, wave animation, wave size). The settings only exist while
 * it is open.
 */
export const viewMenuTrigger = (page: Page): Locator =>
  getEditorFrame(page).getByRole("button", { name: "View options", exact: true });

export const viewMenu = (page: Page): Locator =>
  getEditorFrame(page).getByRole("dialog", { name: "View options", exact: true });

const isOpen = async (page: Page): Promise<boolean> =>
  (await viewMenuTrigger(page).getAttribute("aria-expanded")) === "true";

export async function openViewMenu(page: Page): Promise<void> {
  if (!(await isOpen(page))) await viewMenuTrigger(page).click();
  await expect(viewMenu(page)).toBeVisible();
}

export async function closeViewMenu(page: Page): Promise<void> {
  if (await isOpen(page)) await viewMenuTrigger(page).click();
  await expect(viewMenu(page)).toHaveCount(0);
}

/**
 * Runs `action` against the open View menu — opening it first — and
 * closes it again afterwards if this call opened it, so the menu never
 * lingers over the canvas for the steps that follow.
 */
export async function inViewMenu<T>(page: Page, action: (menu: Locator) => Promise<T>): Promise<T> {
  await expect(viewMenuTrigger(page)).toBeVisible();
  const wasOpen = await isOpen(page);
  await openViewMenu(page);
  try {
    return await action(viewMenu(page));
  } finally {
    if (!wasOpen) await closeViewMenu(page);
  }
}
