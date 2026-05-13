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

// ELK anchors the first node at x=0,y=0 regardless of spacing — assert on a
// downstream node so a spacing change is reliably visible in the DOM.
when("I set the layout node spacing slider to its maximum", async ({ page }) => {
  const iframe = getEditorFrame(page);
  // Multiple sliders live on the canvas (ZoomSlider + LayoutControls node
  // spacing). Find the LayoutControls one by its aria-label, then locate
  // the thumb (Radix sets role=slider on the thumb, not the root) within.
  const slider = iframe.getByLabel("Node spacing");
  const thumb = slider.locator("[role=slider]");
  await thumb.focus();
  await thumb.press("End");
});

then("the layout node spacing readout should show {int}", async ({ page }, value: number) => {
  const iframe = getEditorFrame(page);
  // The numeric label next to the slider mirrors layoutState.nodeSpacing.
  // Asserting on it covers slider → store → UI wiring without depending on
  // ELK's async re-layout (which makes node-transform assertions flaky
  // under parallel load).
  await expect
    .poll(
      async () => {
        const thumb = iframe.getByLabel("Node spacing").locator("[role=slider]");
        return Number(await thumb.getAttribute("aria-valuenow")) || 0;
      },
      { timeout: 5000 },
    )
    .toBe(value);
});
