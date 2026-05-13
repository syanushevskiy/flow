import { expect, type FrameLocator } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `layout-direction.feature`. Verifies behavior that jsdom
 * cannot reach: DOM handle classes after re-measurement, React Flow's
 * viewport transform, and node bounding-box positions after layout.
 *
 * The cross-scenario "before" values are kept on a per-page Map so
 * the captured snapshot survives between BDD step invocations.
 */

const beforeByPage = new WeakMap<object, Map<string, string>>();

function pageBucket(page: object): Map<string, string> {
  const existing = beforeByPage.get(page);
  if (existing) return existing;
  const fresh = new Map<string, string>();
  beforeByPage.set(page, fresh);
  return fresh;
}

async function expectHandleClass(
  iframe: FrameLocator,
  cls: string,
  present: boolean,
): Promise<void> {
  const handle = iframe.locator(cls).first();
  if (present) {
    await expect(handle).toBeVisible({ timeout: 5000 });
  } else {
    await expect(iframe.locator(cls)).toHaveCount(0, { timeout: 5000 });
  }
}

then("the editor should render left and right node handles", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expectHandleClass(iframe, ".react-flow__handle-left", true);
  await expectHandleClass(iframe, ".react-flow__handle-right", true);
});

then("the editor should not render left and right node handles", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expectHandleClass(iframe, ".react-flow__handle-left", false);
  await expectHandleClass(iframe, ".react-flow__handle-right", false);
});

then("the editor should render top and bottom node handles", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expectHandleClass(iframe, ".react-flow__handle-top", true);
  await expectHandleClass(iframe, ".react-flow__handle-bottom", true);
});

then("the editor should not render top and bottom node handles", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expectHandleClass(iframe, ".react-flow__handle-top", false);
  await expectHandleClass(iframe, ".react-flow__handle-bottom", false);
});

when("I capture the current viewport transform as {string}", async ({ page }, key: string) => {
  const iframe = getEditorFrame(page);
  const transform = await iframe
    .locator(".react-flow__viewport")
    .first()
    .evaluate((el) => (el as HTMLElement).style.transform);
  pageBucket(page).set(`viewport:${key}`, transform);
});

then("the viewport transform should differ from {string}", async ({ page }, key: string) => {
  const iframe = getEditorFrame(page);
  const before = pageBucket(page).get(`viewport:${key}`) ?? "";
  await expect
    .poll(
      async () =>
        iframe
          .locator(".react-flow__viewport")
          .first()
          .evaluate((el) => (el as HTMLElement).style.transform),
      { timeout: 5000 },
    )
    .not.toBe(before);
});

when("I capture the position of the first node as {string}", async ({ page }, key: string) => {
  const iframe = getEditorFrame(page);
  const transform = await iframe
    .locator(".react-flow__node")
    .first()
    .evaluate((el) => (el as HTMLElement).style.transform);
  pageBucket(page).set(`node:${key}`, transform);
});

then(
  "the position of the first node should differ from {string}",
  async ({ page }, key: string) => {
    const iframe = getEditorFrame(page);
    const before = pageBucket(page).get(`node:${key}`) ?? "";
    await expect
      .poll(
        async () =>
          iframe
            .locator(".react-flow__node")
            .first()
            .evaluate((el) => (el as HTMLElement).style.transform),
        { timeout: 5000 },
      )
      .not.toBe(before);
  },
);

when("I set the layout node spacing slider to its maximum", async ({ page }) => {
  const iframe = getEditorFrame(page);
  const slider = iframe.getByLabel("Node spacing");
  // Radix slider responds to keyboard — End jumps to max.
  await slider.focus();
  await page.keyboard.press("End");
});
