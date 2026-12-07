import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame, readLastEvent } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `properties-popover*.feature` — the edit-mode properties form
 * that opens anchored next to the selected node or edge.
 *
 * The popover is `data-testid="properties-popover"` (a non-modal
 * `role="dialog"` named "Edit node" / "Edit edge") and carries its anchor
 * as `data-anchor-kind` / `data-anchor-id` plus the side it opened on as
 * `data-side` ("bottom" | "top"). Each property row is a
 * `data-testid="property-row"` whose `<label>` holds the field name and
 * whose value control is labelled "Value".
 *
 * Geometry assertions retry (`toPass`) because pan/zoom animate: they hold
 * the instant the canvas settles.
 */

/**
 * Default popover width (`w-[50rem]`, 800px) — it must not scale with the
 * canvas zoom. A canvas narrower than that plus its 8px margins caps it.
 */
const POPOVER_WIDTH = 800;
const CANVAS_MARGIN = 8;
/**
 * Largest gap allowed between the anchor and the popover, in screen px: the
 * anchor offsets are 12px (node) / 20px (edge point) plus sub-pixel rounding.
 */
const MAX_GAP = 30;
/** Where empty-canvas drags start: top-left of the pane, clear of nodes and panels. */
const DRAG_START = { x: 40, y: 80 };

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const popover = (page: Page) => getEditorFrame(page).getByTestId("properties-popover");

const nodeById = (page: Page, id: string) =>
  getEditorFrame(page).locator(`.react-flow__node[data-id="${id}"]`);

const edgePathById = (page: Page, id: string) =>
  getEditorFrame(page).locator(`.react-flow__edge[data-id="${id}"] .react-flow__edge-path`);

/** The value control of the popover row whose label is exactly `label`. */
const propertyField = (page: Page, label: string) =>
  popover(page)
    .getByTestId("property-row")
    .filter({ has: getEditorFrame(page).getByText(label, { exact: true }) })
    .getByLabel("Value");

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error("element has no bounding box (not rendered)");
  return box;
}

/** One mouse drag from `start` by (dx, dy). */
async function mouseDrag(page: Page, start: { x: number; y: number }, dx: number, dy: number) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + dx, start.y + dy, { steps: 12 });
  await page.mouse.up();
}

const paneBox = (page: Page) => boxOf(getEditorFrame(page).locator(".react-flow__pane"));

/** Drags empty canvas by (dx, dy) from {@link DRAG_START} — a React Flow pan. */
async function dragCanvas(page: Page, dx: number, dy: number) {
  const pane = await paneBox(page);
  await mouseDrag(page, { x: pane.x + DRAG_START.x, y: pane.y + DRAG_START.y }, dx, dy);
}

/** Drags the popover by its header — grabbed on the title, clear of its buttons. */
async function dragPopoverHeader(page: Page, dx: number, dy: number) {
  const title = await boxOf(popover(page).locator("[data-panel-header] h2"));
  await mouseDrag(page, { x: title.x + 20, y: title.y + title.height / 2 }, dx, dy);
}

/**
 * Asserts the popover's vertical attachment to `anchor` on its recorded
 * `side`. Normally it sits beside the anchor, within {@link MAX_GAP} (plus
 * `slack` for anchors that are a point inside a box — an edge midpoint).
 *
 * A canvas too short to hold it there makes it slide over its anchor when
 * it opens, so its header and Save row stay on screen — allowed only when
 * the room on that side really is too small, and it must still overlap
 * the anchor. (It keeps that offset as the canvas pans and zooms, so it
 * may then leave the canvas; "fully inside the canvas" is its own step.)
 */
async function expectAttachedOnSide(page: Page, side: string | null, p: Box, a: Box, slack = 0) {
  const pane = await paneBox(page);
  const gap = side === "top" ? a.y - (p.y + p.height) : p.y - (a.y + a.height);
  if (gap >= -1) {
    expect(gap, `gap between popover (${side}) and its anchor`).toBeLessThanOrEqual(
      MAX_GAP + slack,
    );
    return;
  }
  const room = side === "top" ? a.y - pane.y : pane.y + pane.height - (a.y + a.height);
  expect(room, `room ${side === "top" ? "above" : "below"} the anchor`).toBeLessThan(
    p.height + MAX_GAP + slack,
  );
  expect(p.y, "popover starts above the anchor's bottom edge").toBeLessThanOrEqual(
    a.y + a.height + 1,
  );
  expect(p.y + p.height, "popover ends below the anchor's top edge").toBeGreaterThanOrEqual(
    a.y - 1,
  );
}

/**
 * Asserts the popover is attached to `anchor`: it overlaps it horizontally
 * and is attached on its recorded side (see {@link expectAttachedOnSide}).
 */
async function expectPopoverNextTo(page: Page, anchor: () => Promise<Box>, slack = 0) {
  await expect(async () => {
    const side = await popover(page).getAttribute("data-side");
    const p = await boxOf(popover(page));
    const a = await anchor();
    await expectAttachedOnSide(page, side, p, a, slack);
    expect(p.x, "popover starts left of the anchor's right edge").toBeLessThanOrEqual(
      a.x + a.width + 1,
    );
    expect(p.x + p.width, "popover ends right of the anchor's left edge").toBeGreaterThanOrEqual(
      a.x - 1,
    );
  }).toPass({ timeout: 5000 });
}

/** An anchor box collapsed to its centre point — for edge paths and labels. */
const centreOf = async (locator: Locator): Promise<Box> => {
  const box = await boxOf(locator);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: 0, height: 0 };
};

const rememberedNodeBoxes = new WeakMap<Page, Box>();
const rememberedPopoverBoxes = new WeakMap<Page, Box>();

/** The `changes` entries NODE_UPDATED / EDGE_UPDATED carry (api `PropertyChange`). */
interface ReportedChange {
  field: string;
  key?: string;
  label: string;
  previous?: unknown;
  value?: unknown;
}
const lastUpdateChanges = new WeakMap<Page, ReportedChange[]>();

const remembered = <T>(map: WeakMap<Page, T>, page: Page, what: string): T => {
  const value = map.get(page);
  expect(value, `a prior step must remember ${what}`).toBeTruthy();
  return value!;
};

// ── Actions ──────────────────────────────────────────────────────────────

when("I click the node {string}", async ({ page }, id: string) => {
  await nodeById(page, id).click();
});

when(
  "I type {string} into the properties {string} field",
  async ({ page }, value: string, label: string) => {
    await propertyField(page, label).fill(value);
  },
);

when("I click at the end of the properties {string} field", async ({ page }, label: string) => {
  // A click past the text puts the caret after its last character on every
  // platform — unlike End, which on macOS scrolls instead of moving it.
  const field = propertyField(page, label);
  const box = await boxOf(field);
  await field.click({ position: { x: box.width - 6, y: box.height / 2 } });
});

when(
  "I press {string} in the properties {string} field",
  async ({ page }, key: string, label: string) => {
    await propertyField(page, label).press(key);
  },
);

when("I save the properties form", async ({ page }) => {
  await popover(page).getByRole("button", { name: "Save", exact: true }).click();
});

when("I cancel the properties form", async ({ page }) => {
  await popover(page).getByRole("button", { name: "Cancel", exact: true }).click();
});

when("I close the properties form with its close button", async ({ page }) => {
  await popover(page).getByRole("button", { name: "Close properties" }).click();
});

when("I remember where node {string} is on screen", async ({ page }, id: string) => {
  rememberedNodeBoxes.set(page, await boxOf(nodeById(page, id)));
});

when(
  "I drag the empty canvas by {int} by {int} pixels",
  async ({ page }, dx: number, dy: number) => {
    await dragCanvas(page, dx, dy);
  },
);

when(
  "I drag the empty canvas until node {string} is near the bottom edge",
  async ({ page }, id: string) => {
    const pane = await boxOf(getEditorFrame(page).locator(".react-flow__pane"));
    const node = await boxOf(nodeById(page, id));
    // Leave ~70px under the node: too little for the form, plenty above it.
    const targetBottom = pane.y + pane.height - 70;
    await dragCanvas(page, 0, Math.round(targetBottom - (node.y + node.height)));
    await expect(async () => {
      const moved = await boxOf(nodeById(page, id));
      expect(moved.y + moved.height).toBeGreaterThan(pane.y + pane.height - 110);
      expect(moved.y + moved.height).toBeLessThan(pane.y + pane.height - 30);
    }).toPass({ timeout: 5000 });
  },
);

// ── Assertions ───────────────────────────────────────────────────────────

then("the properties popover should be open", async ({ page }) => {
  await expect(popover(page)).toBeVisible({ timeout: 5000 });
});

then("the properties popover should be closed", async ({ page }) => {
  await expect(popover(page)).toHaveCount(0, { timeout: 5000 });
});

then("the properties popover should be anchored to node {string}", async ({ page }, id: string) => {
  await expect(popover(page)).toHaveAttribute("data-anchor-kind", "node");
  await expect(popover(page)).toHaveAttribute("data-anchor-id", id);
});

then("the properties popover should be anchored to edge {string}", async ({ page }, id: string) => {
  await expect(popover(page)).toHaveAttribute("data-anchor-kind", "edge");
  await expect(popover(page)).toHaveAttribute("data-anchor-id", id);
});

then("the properties popover should be titled {string}", async ({ page }, title: string) => {
  await expect(popover(page)).toHaveAccessibleName(title);
});

then("the properties popover should name {string}", async ({ page }, name: string) => {
  await expect(popover(page)).toContainText(name);
});

then("the properties popover should sit next to node {string}", async ({ page }, id: string) => {
  await expectPopoverNextTo(page, () => boxOf(nodeById(page, id)));
});

then("the properties popover should sit next to edge {string}", async ({ page }, id: string) => {
  // The popover anchors at the route's midpoint; the path's box centre is
  // within half the path's height of it.
  const path = await boxOf(edgePathById(page, id));
  await expectPopoverNextTo(page, () => centreOf(edgePathById(page, id)), path.height / 2);
});

then(
  "the properties popover should sit next to the edge label {string}",
  async ({ page }, text: string) => {
    const label = getEditorFrame(page).locator('[data-testid="edge-label"]', { hasText: text });
    await expectPopoverNextTo(page, () => centreOf(label));
  },
);

then("the properties popover should open above node {string}", async ({ page }, id: string) => {
  await expect(popover(page)).toHaveAttribute("data-side", "top");
  await expect(async () => {
    const p = await boxOf(popover(page));
    const node = await boxOf(nodeById(page, id));
    await expectAttachedOnSide(page, "top", p, node);
  }).toPass({ timeout: 5000 });
});

then("the properties popover should keep its on-screen width", async ({ page }) => {
  await expect(async () => {
    const p = await boxOf(popover(page));
    const pane = await paneBox(page);
    const expected = Math.min(POPOVER_WIDTH, pane.width - 2 * CANVAS_MARGIN);
    expect(Math.abs(p.width - expected)).toBeLessThanOrEqual(2);
  }).toPass({ timeout: 5000 });
});

then(
  "the properties {string} field should show {string}",
  async ({ page }, label: string, value: string) => {
    await expect(propertyField(page, label)).toHaveValue(value, { timeout: 5000 });
  },
);

then("the properties {string} field should be read-only", async ({ page }, label: string) => {
  await expect(propertyField(page, label)).toBeDisabled();
});

then("the properties {string} field should be editable", async ({ page }, label: string) => {
  await expect(propertyField(page, label)).toBeEnabled();
});

then("the properties popover should offer a {string} button", async ({ page }, name: string) => {
  await expect(popover(page).getByRole("button", { name, exact: true })).toBeVisible();
});

then(
  "the properties popover should not offer a {string} button",
  async ({ page }, name: string) => {
    await expect(popover(page).getByRole("button", { name, exact: true })).toHaveCount(0);
  },
);

then("the properties popover should be fully inside the canvas", async ({ page }) => {
  await expect(async () => {
    const pane = await paneBox(page);
    const form = await boxOf(popover(page));
    expect(form.y, "top edge (header) inside the canvas").toBeGreaterThanOrEqual(pane.y);
    expect(form.x, "left edge inside the canvas").toBeGreaterThanOrEqual(pane.x);
    expect(form.y + form.height, "bottom edge inside the canvas").toBeLessThanOrEqual(
      pane.y + pane.height,
    );
    expect(form.x + form.width, "right edge inside the canvas").toBeLessThanOrEqual(
      pane.x + pane.width,
    );
  }).toPass({ timeout: 5000 });
});

then(
  "the node {string} should display the title {string}",
  async ({ page }, id: string, title: string) => {
    await expect(nodeById(page, id).locator(".text-sm.font-bold").first()).toHaveText(title, {
      timeout: 5000,
    });
  },
);

then("node {string} should have moved on screen", async ({ page }, id: string) => {
  const before = rememberedNodeBoxes.get(page);
  expect(before, "a prior step must remember the node's position").toBeTruthy();
  await expect(async () => {
    const now = await boxOf(nodeById(page, id));
    expect(Math.abs(now.x - before!.x) + Math.abs(now.y - before!.y)).toBeGreaterThan(50);
  }).toPass({ timeout: 5000 });
});

then("node {string} should have grown on screen", async ({ page }, id: string) => {
  const before = rememberedNodeBoxes.get(page);
  expect(before, "a prior step must remember the node's size").toBeTruthy();
  await expect(async () => {
    const now = await boxOf(nodeById(page, id));
    expect(now.width).toBeGreaterThan(before!.width * 1.1);
  }).toPass({ timeout: 5000 });
});

// ── Moving and resizing the form ─────────────────────────────────────────

when(
  "I remember where the properties popover and node {string} are",
  async ({ page }, id: string) => {
    rememberedPopoverBoxes.set(page, await boxOf(popover(page)));
    rememberedNodeBoxes.set(page, await boxOf(nodeById(page, id)));
  },
);

when(
  "I drag the properties popover by its header by {int} by {int} pixels",
  async ({ page }, dx: number, dy: number) => {
    await dragPopoverHeader(page, dx, dy);
  },
);

when("I drag the properties popover by its header past the top of the canvas", async ({ page }) => {
  // End the drag 30px above the canvas — over the editor toolbar, still
  // inside the iframe (so the iframe keeps getting the pointer) — which
  // would put the form's top well above the canvas edge unless stopped.
  const pane = await paneBox(page);
  const title = await boxOf(popover(page).locator("[data-panel-header] h2"));
  const grabY = title.y + title.height / 2;
  await dragPopoverHeader(page, 0, Math.round(pane.y - 30 - grabY));
});

when(
  "I drag the properties popover resize grip by {int} by {int} pixels",
  async ({ page }, dx: number, dy: number) => {
    // The drag has to end inside the editor iframe, or the iframe stops
    // receiving the pointer. If the form sits too close to the canvas's
    // bottom/right edge for that, first move it out of the way by its header.
    const pane = await paneBox(page);
    const form = await boxOf(popover(page));
    const lackY = form.y + form.height + dy + 16 - (pane.y + pane.height);
    const lackX = form.x + form.width + dx + 16 - (pane.x + pane.width);
    if (lackX > 0 || lackY > 0) {
      await dragPopoverHeader(page, -Math.max(0, lackX), -Math.max(0, lackY));
    }
    rememberedPopoverBoxes.set(page, await boxOf(popover(page)));
    const grip = await boxOf(popover(page).getByRole("button", { name: "Resize panel" }));
    await mouseDrag(page, { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 }, dx, dy);
  },
);

when("I double-click the properties popover header", async ({ page }) => {
  await popover(page).locator("[data-panel-header] h2").dblclick();
});

when("I click the {string} button in the properties popover", async ({ page }, name: string) => {
  await popover(page).getByRole("button", { name, exact: true }).click();
});

then(
  "the properties popover should have moved by {int} by {int} pixels",
  async ({ page }, dx: number, dy: number) => {
    const before = remembered(rememberedPopoverBoxes, page, "the popover's position");
    await expect(async () => {
      const now = await boxOf(popover(page));
      expect(Math.abs(now.x - before.x - dx), "horizontal move").toBeLessThanOrEqual(3);
      expect(Math.abs(now.y - before.y - dy), "vertical move").toBeLessThanOrEqual(3);
    }).toPass({ timeout: 5000 });
  },
);

then("node {string} should not have moved on screen", async ({ page }, id: string) => {
  const before = remembered(rememberedNodeBoxes, page, "the node's position");
  const now = await boxOf(nodeById(page, id));
  expect(Math.abs(now.x - before.x) + Math.abs(now.y - before.y)).toBeLessThanOrEqual(1);
});

then(
  "the properties popover should have kept its place relative to node {string}",
  async ({ page }, id: string) => {
    const formBefore = remembered(rememberedPopoverBoxes, page, "the popover's position");
    const nodeBefore = remembered(rememberedNodeBoxes, page, "the node's position");
    await expect(async () => {
      const form = await boxOf(popover(page));
      const node = await boxOf(nodeById(page, id));
      const drift = {
        x: form.x - node.x - (formBefore.x - nodeBefore.x),
        y: form.y - node.y - (formBefore.y - nodeBefore.y),
      };
      expect(Math.abs(drift.x), "horizontal drift from the node").toBeLessThanOrEqual(2);
      expect(Math.abs(drift.y), "vertical drift from the node").toBeLessThanOrEqual(2);
    }).toPass({ timeout: 5000 });
  },
);

then(
  "the properties popover should have grown by {int} by {int} pixels",
  async ({ page }, dw: number, dh: number) => {
    const before = remembered(rememberedPopoverBoxes, page, "the popover's size");
    await expect(async () => {
      const now = await boxOf(popover(page));
      expect(Math.abs(now.width - before.width - dw), "width gain").toBeLessThanOrEqual(3);
      expect(Math.abs(now.height - before.height - dh), "height gain").toBeLessThanOrEqual(3);
      // The grip resizes from the bottom-right: the top-left corner stays put.
      expect(Math.abs(now.x - before.x), "left edge").toBeLessThanOrEqual(3);
      expect(Math.abs(now.y - before.y), "top edge").toBeLessThanOrEqual(3);
    }).toPass({ timeout: 5000 });
  },
);

then("the properties popover should be expanded", async ({ page }) => {
  await expect(popover(page)).toHaveAttribute("data-expanded", "true");
});

then("the properties popover should not be expanded", async ({ page }) => {
  await expect(popover(page)).toHaveAttribute("data-expanded", "false");
});

then("the properties popover should be wider than it was", async ({ page }) => {
  const before = remembered(rememberedPopoverBoxes, page, "the popover's size");
  await expect(async () => {
    expect((await boxOf(popover(page))).width).toBeGreaterThan(before.width + 100);
  }).toPass({ timeout: 5000 });
});

// ── What Save reported ───────────────────────────────────────────────────

then(
  "the last host event should be {string} for {string}",
  async ({ page }, type: string, id: string) => {
    await expect.poll(async () => (await readLastEvent(page))?.type, { timeout: 5000 }).toBe(type);
    const event = await readLastEvent(page);
    const payload = event?.payload as
      | { nodeId?: string; edgeId?: string; changes?: ReportedChange[] }
      | undefined;
    expect(payload?.nodeId ?? payload?.edgeId).toBe(id);
    expect(Array.isArray(payload?.changes), "the event carries a `changes` list").toBe(true);
    lastUpdateChanges.set(page, payload!.changes!);
  },
);

const reportedChange = (page: Page, label: string): ReportedChange => {
  const changes = remembered(lastUpdateChanges, page, "the last update event");
  const change = changes.find((c) => c.label === label);
  expect(change, `a change for "${label}" in ${JSON.stringify(changes)}`).toBeTruthy();
  return change!;
};

then(
  "it should report {string} changed from {string} to {string}",
  async ({ page }, label: string, from: string, to: string) => {
    const change = reportedChange(page, label);
    expect(change.previous).toBe(from);
    expect(change.value).toBe(to);
  },
);

then("it should report {string} set to {string}", async ({ page }, label: string, to: string) => {
  expect(reportedChange(page, label).value).toBe(to);
});

/** For a structured value (the edge condition AST): compared as JSON. */
then("it should report the {string} as {string}", async ({ page }, label: string, json: string) => {
  expect(reportedChange(page, label).value).toEqual(JSON.parse(json));
});

then("it should report the {string} removed", async ({ page }, label: string) => {
  const change = reportedChange(page, label);
  expect(change.previous, `"${label}" had a value before`).toBeDefined();
  // `undefined` does not survive the host's JSON event log: the key is simply gone.
  expect(change.value).toBeUndefined();
});

then("it should report {int} change(s)", async ({ page }, count: number) => {
  expect(remembered(lastUpdateChanges, page, "the last update event")).toHaveLength(count);
});
