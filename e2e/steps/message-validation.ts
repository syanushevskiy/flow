import { createBdd } from "playwright-bdd";
import { EDITOR_FRAME_SELECTOR } from "../helpers/iframe";

const { When: when } = createBdd();

/**
 * Steps used by `message-validation.feature` to probe the editor's
 * incoming-message validation. These steps post messages directly to
 * the iframe's contentWindow via `page.evaluate` so we can craft payloads
 * the playground UI would never produce (unknown type, malformed data).
 */

when("the host posts an unknown message type to the editor", async ({ page }) => {
  await page.evaluate((selector) => {
    const iframe = document.querySelector(selector) as HTMLIFrameElement | null;
    iframe?.contentWindow?.postMessage(
      { type: "TOTALLY_NOT_A_REAL_MESSAGE", payload: { foo: "bar" } },
      "*",
    );
  }, EDITOR_FRAME_SELECTOR);
});

when("the host posts a malformed FLOW_DATA message to the editor", async ({ page }) => {
  await page.evaluate((selector) => {
    const iframe = document.querySelector(selector) as HTMLIFrameElement | null;
    iframe?.contentWindow?.postMessage(
      {
        type: "FLOW_DATA",
        // `data` must be a FlowData object (a `nodes` + `edges` graph) — an
        // arbitrary object with neither should be rejected by zod.
        payload: { data: { not: "a valid flow" } },
      },
      "*",
    );
  }, EDITOR_FRAME_SELECTOR);
});
