import { expect } from "@playwright/test";
import { Given, When, Then, createBdd } from "playwright-bdd";

const { Given: given, When: when, Then: then } = createBdd();

given("the playground is open", async ({ page }) => {
  await page.goto("/?flow=local");
});

given("the editor iframe is ready", async ({ page }) => {
  await expect(page.getByText("Editor ready: Yes")).toBeVisible({ timeout: 15000 });
});

when("I select the {string} example from the dropdown", async ({ page }, name: string) => {
  const select = page.getByLabel("Select example");
  await select.selectOption({ label: name });
});

when("I click the {string} button", async ({ page }, name: string) => {
  await page.getByRole("button", { name }).click();
});

then("the editor should display {int} node(s)", async ({ page }, count: number) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const nodes = iframe.locator(".react-flow__node");
  await expect(nodes).toHaveCount(count, { timeout: 10000 });
});
