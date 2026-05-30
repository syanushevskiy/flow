import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { waitForFlowLoaded } from "../helpers/iframe";

const { Given: given, When: when, Then: then } = createBdd();

given("the playground is open", async ({ page }) => {
  await page.goto("/?flow=local");
});

given("the editor iframe is ready", async ({ page }) => {
  await expect(page.getByText("Editor ready: Yes")).toBeVisible({ timeout: 15000 });

  // Disable pointer events on the MiniMap so it cannot intercept clicks
  // on nodes positioned underneath it in the bottom-right corner.
  const iframeHandle = await page.locator("iframe[title='Flow Editor']").elementHandle();
  const frame = await iframeHandle?.contentFrame();
  await frame?.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = ".react-flow__minimap { pointer-events: none !important; }";
    document.head.appendChild(style);
  });
});

when("I select the {string} example from the dropdown", async ({ page }, name: string) => {
  const select = page.getByLabel("Select example");
  await select.selectOption({ label: name });
});

when("I click the {string} button", async ({ page }, name: string) => {
  await page.getByRole("button", { name }).click();
  // Sending an example kicks off an async load; gate on the host's
  // FLOW_DATA_LOADED event (its "Loading flow…" indicator clearing)
  // so the next step starts from a known-loaded state instead of
  // racing the load.
  if (name === "Send") {
    await waitForFlowLoaded(page);
  }
});

then("the editor should display {int} node(s)", async ({ page }, count: number) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const nodes = iframe.locator(".react-flow__node");
  await expect(nodes).toHaveCount(count, { timeout: 10000 });
});
