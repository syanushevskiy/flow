import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Then: then } = createBdd();

then(
  "I should see {int} node(s) with {string} text in the editor",
  async ({ page }, count: number, text: string) => {
    const iframe = page.frameLocator("iframe[title='Flow Editor']");
    const matches = iframe.locator(".react-flow__node", { hasText: text });
    await expect(matches).toHaveCount(count, { timeout: 10000 });
  },
);

then(
  "I should see at least {int} status ring(s) in the editor",
  async ({ page }, minCount: number) => {
    const iframe = page.frameLocator("iframe[title='Flow Editor']");
    // Status rings are rendered as SVG rect elements inside the node
    const rings = iframe.locator(".react-flow__node svg rect");
    await expect(rings.first()).toBeVisible({ timeout: 10000 });
    const count = await rings.count();
    expect(count).toBeGreaterThanOrEqual(minCount);
  },
);

then(
  "I should see a progress wave with {int} animated segment(s) in the editor",
  async ({ page }, segmentCount: number) => {
    const iframe = page.frameLocator("iframe[title='Flow Editor']");
    // Comets used to be SMIL `<animateMotion>` strings; they're now
    // real `<circle>` elements with `data-comet-particle`, driven by
    // WAAPI from `CometSvg`. The attribute is the stable selector —
    // present whether or not the browser actually animates them.
    const particles = iframe.locator(".react-flow__edges circle[data-comet-particle]");
    await expect(particles.first()).toBeAttached({ timeout: 10000 });
    const count = await particles.count();
    // Each segment renders 2 + tailCount particles (head + glow + tail).
    // Assert ≥ 2 per segment so the test stays robust if `tailCount`
    // is tuned at the data layer.
    expect(count).toBeGreaterThanOrEqual(segmentCount * 2);
  },
);

then("the progress wave should run on edge {string}", async ({ page }, edgeId: string) => {
  // Pin the predecessor-selection contract: `deriveProgressWave`
  // prefers ring-bearing predecessors at every step, so the comet
  // takes the success/running edge over an animated/regular one on
  // a diamond. The assertion looks for a `data-comet-particle`
  // child inside the specific React Flow edge wrapper.
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const cometOnEdge = iframe.locator(
    `.react-flow__edge[data-id="${edgeId}"] circle[data-comet-particle]`,
  );
  await expect(cometOnEdge.first()).toBeAttached({ timeout: 10000 });
});

then("the progress wave should NOT run on edge {string}", async ({ page }, edgeId: string) => {
  const iframe = page.frameLocator("iframe[title='Flow Editor']");
  const cometOnEdge = iframe.locator(
    `.react-flow__edge[data-id="${edgeId}"] circle[data-comet-particle]`,
  );
  await expect(cometOnEdge).toHaveCount(0);
});
