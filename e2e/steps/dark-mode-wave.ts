import { createBdd } from "playwright-bdd";
import { EDITOR_FRAME_SELECTOR } from "../helpers/iframe";

const { Then: then } = createBdd();

then(
  "the editor iframe should have the {string} class on its html element",
  async ({ page }, expectedClass: string) => {
    const iframeHandle = await page.locator(EDITOR_FRAME_SELECTOR).elementHandle();
    const frame = await iframeHandle?.contentFrame();
    if (!frame) throw new Error("Could not access editor iframe content frame");

    const opposite = expectedClass === "dark" ? "light" : "dark";

    // Wait for the expected class to appear and the opposite to be removed.
    await frame.waitForFunction(
      ([want, unwant]: string[]) =>
        document.documentElement.classList.contains(want) &&
        !document.documentElement.classList.contains(unwant),
      [expectedClass, opposite],
      { timeout: 10000 },
    );
  },
);
