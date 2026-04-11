import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps used by `node-action-events.feature`. They click per-node action
 * buttons inside the editor iframe and assert on the JSON rendered in the
 * playground's "Last event" panel.
 */

when("I click the {string} button on the first node", async ({ page }, name: string) => {
  const iframe = getEditorFrame(page);
  const firstNode = iframe.locator(".react-flow__node").first();
  await firstNode.locator(`button[aria-label="${name}"]`).click();
});

then("the host should receive a {string} event", async ({ page }, eventType: string) => {
  const panel = page.locator("pre", { hasText: "Last event:" }).first();
  await expect(panel).toContainText(`"type": "${eventType}"`, {
    timeout: 5000,
  });
});
