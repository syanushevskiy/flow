import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { Then: then } = createBdd();

/**
 * Steps for `appendix-sql-highlight.feature`. The SQL renderer emits
 * `data-appendix-type="sql"` on the `<dd>` and `data-token="<kind>"` on
 * each colour-classified span, so e2e can assert on the semantic markup
 * rather than fragile colour-class strings.
 */

then("the editor should render at least one SQL appendix block", async ({ page }) => {
  const iframe = getEditorFrame(page);
  await expect(iframe.locator('[data-appendix-type="sql"]').first()).toBeVisible({
    timeout: 5000,
  });
});

then("the editor should render at least one SQL keyword token", async ({ page }) => {
  const iframe = getEditorFrame(page);
  // At least one keyword token must appear inside an SQL block. The
  // tokenizer marks SELECT / FROM / WHERE / INSERT / etc. as
  // data-token="keyword".
  await expect
    .poll(() => iframe.locator('[data-appendix-type="sql"] [data-token="keyword"]').count(), {
      timeout: 5000,
    })
    .toBeGreaterThanOrEqual(1);
});

then("a SQL appendix block should contain multiple lines", async ({ page }) => {
  const iframe = getEditorFrame(page);
  const dd = iframe.locator('[data-appendix-type="sql"]').first();
  await dd.waitFor({ state: "visible", timeout: 5000 });
  const text = await dd.evaluate((el) => (el as HTMLElement).textContent ?? "");
  expect(text.includes("\n")).toBe(true);
});
