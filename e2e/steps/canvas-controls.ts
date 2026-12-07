import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";
import { openViewMenu, viewMenu, viewMenuTrigger } from "../helpers/view-menu";

const { Given: given, When: when, Then: then } = createBdd();

/**
 * Steps for `canvas-controls.feature`: the View menu top-right and the
 * navigation bar bottom-left (`role="group"` "Canvas navigation": Zoom
 * out · "Zoom 103%" menu · Zoom in · Fit view · Minimap), with the
 * minimap (`data-testid="rf__minimap"`) opening above it.
 */

/** How close to its corner a control sits, in px — React Flow's 15px panel margin plus rounding. */
const CORNER_SLACK = 24;

const navBar = (page: Page) =>
  getEditorFrame(page).getByRole("group", { name: "Canvas navigation", exact: true });
const zoomLevel = (page: Page) => navBar(page).getByRole("button", { name: /^Zoom \d+%$/ });
const minimap = (page: Page) => getEditorFrame(page).getByTestId("rf__minimap");
const pane = (page: Page) => getEditorFrame(page).locator(".react-flow__pane");

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("element has no bounding box (not rendered)");
  return box;
}

/** The zoom level the bar shows, as a number of percent ("Zoom 103%" → 103). */
async function readZoom(page: Page): Promise<number> {
  return Number(((await zoomLevel(page).textContent()) ?? "").replace(/\D/g, ""));
}

const rememberedZoom = new WeakMap<Page, number>();

given(
  "the browser window is {int} by {int} pixels",
  async ({ page }, width: number, height: number) => {
    await page.setViewportSize({ width, height });
  },
);

// ── View menu ────────────────────────────────────────────────────────────

then(
  "the View button should sit in the top-right corner, after {string}",
  async ({ page }, before: string) => {
    const canvas = await boxOf(pane(page));
    const view = await boxOf(viewMenuTrigger(page));
    const neighbour = await boxOf(
      getEditorFrame(page).getByRole("button", { name: before, exact: true }),
    );
    expect(canvas.x + canvas.width - (view.x + view.width)).toBeLessThanOrEqual(CORNER_SLACK);
    expect(view.y - canvas.y).toBeLessThanOrEqual(CORNER_SLACK);
    // Same row, the View button last.
    expect(Math.abs(neighbour.y - view.y)).toBeLessThanOrEqual(4);
    expect(neighbour.x + neighbour.width).toBeLessThanOrEqual(view.x);
  },
);

when("I open the View menu", async ({ page }) => {
  await openViewMenu(page);
});

then("the View menu should show the sections {string}", async ({ page }, sections: string) => {
  await expect(viewMenu(page).getByRole("heading")).toHaveText(sections.split(/,\s*/));
});

then("the View menu should be closed", async ({ page }) => {
  await expect(viewMenu(page)).toHaveCount(0);
  await expect(viewMenuTrigger(page)).toHaveAttribute("aria-expanded", "false");
});

// ── Navigation bar ───────────────────────────────────────────────────────

then("the canvas navigation bar should sit in the bottom-left corner", async ({ page }) => {
  const canvas = await boxOf(pane(page));
  const bar = await boxOf(navBar(page));
  expect(bar.x - canvas.x).toBeLessThanOrEqual(CORNER_SLACK);
  expect(canvas.y + canvas.height - (bar.y + bar.height)).toBeLessThanOrEqual(CORNER_SLACK);
});

then("the minimap should be hidden", async ({ page }) => {
  await expect(minimap(page)).toHaveCount(0);
  await expect(navBar(page).getByRole("button", { name: "Minimap" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

then("the minimap should open above the navigation bar", async ({ page }) => {
  await expect(minimap(page)).toBeVisible();
  const map = await boxOf(minimap(page));
  const bar = await boxOf(navBar(page));
  expect(map.y + map.height, "the map ends above the bar").toBeLessThanOrEqual(bar.y);
  expect(Math.abs(map.x - bar.x), "the map lines up with the bar").toBeLessThanOrEqual(2);
});

/**
 * Presses `key` with the keyboard inside the editor. Keys only reach the
 * iframe while something in it has focus — if nothing does, the empty
 * canvas is clicked first (top-left, clear of nodes and panels).
 */
when("I press {string} on the canvas", async ({ page }, key: string) => {
  const focused = await getEditorFrame(page)
    .locator("body")
    .evaluate(() => document.hasFocus() && document.activeElement !== document.body);
  if (!focused) await pane(page).click({ position: { x: 40, y: 80 } });
  await page.keyboard.press(key);
});

when("I choose {string} in the zoom menu", async ({ page }, item: string) => {
  await zoomLevel(page).click();
  // Items are named with their shortcut appended ("Zoom to 100%⇧0").
  await getEditorFrame(page)
    .getByRole("menuitem", { name: new RegExp(`^${item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) })
    .click();
});

then("the zoom level should read {string}", async ({ page }, level: string) => {
  await expect(zoomLevel(page)).toHaveAccessibleName(`Zoom ${level}`);
});

when("I remember the zoom level", async ({ page }) => {
  rememberedZoom.set(page, await readZoom(page));
});

then(/^the zoom level should be (higher|lower) than it was$/, async ({ page }, way: string) => {
  const before = rememberedZoom.get(page) ?? Number.NaN;
  expect(before, "a prior step must remember the zoom level").toBeGreaterThan(0);
  const now = expect.poll(() => readZoom(page), { timeout: 5000 });
  if (way === "higher") await now.toBeGreaterThan(before);
  else await now.toBeLessThan(before);
});
