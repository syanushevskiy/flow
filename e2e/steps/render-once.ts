import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import type { Frame, Page } from "@playwright/test";
import { getEditorFrame } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `render-once.feature`. A MutationObserver installed inside the
 * editor iframe records, per node id, the set of distinct `transform`
 * values committed to the DOM during a load. One geometry = the node
 * mounted straight at its ELK position; two = it flashed at the origin
 * then jumped (layout thrash).
 */

/** The editor runs in a separate-origin iframe; grab its Frame for evaluate. */
function editorFrame(page: Page): Frame {
  const frame = page
    .frames()
    .find((f) => f.url().includes("xsight-flow") || f.url().includes(":5773"));
  if (!frame) throw new Error("Editor iframe frame not found");
  return frame;
}

when("I start recording node geometry changes", async ({ page }) => {
  const frame = editorFrame(page);
  await frame.evaluate(() => {
    const w = window as unknown as {
      __geo?: Map<string, Set<string>>;
      __geoObs?: MutationObserver;
    };
    w.__geo = new Map();
    w.__geoObs?.disconnect();
    const record = (el: Node) => {
      if (!(el instanceof HTMLElement) || !el.classList.contains("react-flow__node")) return;
      const id = el.getAttribute("data-id") ?? "?";
      const set = w.__geo!.get(id) ?? new Set<string>();
      set.add(el.style.transform || "");
      w.__geo!.set(id, set);
    };
    const obs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes") record(m.target);
        if (m.type === "childList") m.addedNodes.forEach(record);
      }
    });
    obs.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["style"],
    });
    w.__geoObs = obs;
  });
});

then("every node should have committed exactly one geometry", async ({ page }) => {
  // Let the layout settle (the deterministic signal) plus a beat for any
  // trailing commit before reading the recorded geometries.
  const iframe = getEditorFrame(page);
  await expect(iframe.locator('[data-layout-pending="false"]').first()).toBeAttached({
    timeout: 10000,
  });

  const counts = await editorFrame(page).evaluate(() => {
    const w = window as unknown as { __geo: Map<string, Set<string>> };
    const out: Record<string, number> = {};
    for (const [id, set] of w.__geo.entries()) out[id] = set.size;
    return out;
  });

  const ids = Object.keys(counts);
  expect(ids.length, "no node geometries were recorded").toBeGreaterThan(0);
  const thrashed = ids.filter((id) => counts[id] !== 1);
  expect(
    thrashed,
    `nodes that re-rendered with a different geometry: ${thrashed
      .map((id) => `${id}=${counts[id]}`)
      .join(", ")}`,
  ).toEqual([]);
});
