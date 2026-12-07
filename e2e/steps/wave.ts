import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame, waitForLayoutSettled } from "../helpers/iframe";
import { inViewMenu } from "../helpers/view-menu";
import {
  JOIN_TOLERANCE_PX,
  TIME_TOLERANCE_S,
  WAVE_STREAK,
  layerBrightness,
  lightUps,
  markWave,
  markedWave,
  measureSwell,
  readWave,
  ringGaps,
  ringSideOf,
  segmentEnd,
  segmentKey,
  watchIntrusion,
  watchWave,
  waveOn,
  waveWhere,
  type Point,
  type Side,
  type WaveSegment,
} from "../helpers/wave";

const { Given: given, When: when, Then: then } = createBdd();

/**
 * Steps for the progress-wave features (`progress-wave`, `wave-look`,
 * `wave-controls`, `wave-layouts`, `wave-topologies`,
 * `wave-live-execution`). They assert what the wave *declares* — the
 * `data-wave-*` timing and the route every streak carries — and, in a
 * few scenarios, what it actually *draws* frame by frame.
 *
 * Scenarios name nodes by the title printed on them, and edges by the
 * two nodes they join — what a person sees on the canvas. The steps look
 * the ids up from that.
 *
 * Every assertion retries (see `waveWhere`): after a layout change the
 * wave is re-timed a moment later, and the steps wait for it instead of
 * sleeping.
 */

// ── Finding nodes and edges by what is on screen ──────────────────────────

/** Id of the node whose title reads `title`. */
async function nodeIdOf(page: Page, title: string): Promise<string> {
  const frame = getEditorFrame(page);
  const node = frame
    .locator(".react-flow__node")
    .filter({ has: frame.getByText(title, { exact: true }) });
  await expect(node, `exactly one node titled "${title}"`).toHaveCount(1);
  return (await node.getAttribute("data-id")) ?? "";
}

/** Id of the edge drawn from the node titled `from` to the node titled `to`. */
async function edgeIdOf(page: Page, from: string, to: string): Promise<string> {
  const [source, target] = [await nodeIdOf(page, from), await nodeIdOf(page, to)];
  // React Flow labels every edge with the ids of the two nodes it joins.
  const edge = getEditorFrame(page).locator(
    `.react-flow__edge[aria-label="Edge from ${source} to ${target}"]`,
  );
  await expect(edge, `exactly one edge from "${from}" to "${to}"`).toHaveCount(1);
  return (await edge.getAttribute("data-id")) ?? "";
}

// ── Small pure helpers ────────────────────────────────────────────────────

const near = (a: number, b: number, tolerance: number): boolean => Math.abs(a - b) <= tolerance;

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

const transits = (segments: WaveSegment[]): WaveSegment[] =>
  segments.filter((segment) => segment.mode === "transit");

const loops = (segments: WaveSegment[]): WaveSegment[] =>
  segments.filter((segment) => segment.mode === "loop");

const find = (segments: WaveSegment[], on: WaveSegment["on"], id: string) =>
  segments.find((segment) => segment.on === on && segment.id === id);

/** The stretch the wave was on just before `segment` — the one that ends as it starts, nearest by. */
const previousOf = (segment: WaveSegment, segments: WaveSegment[]): WaveSegment | undefined =>
  transits(segments)
    .filter(
      (other) => other !== segment && near(segmentEnd(other), segment.start, TIME_TOLERANCE_S),
    )
    .sort((a, b) => distance(a.to, segment.from) - distance(b.to, segment.from))[0];

/** Stretches the wave reaches after it has already been somewhere else. */
const followers = (segments: WaveSegment[]): WaveSegment[] =>
  segments.filter((segment) => segment.start > TIME_TOLERANCE_S);

/** Seconds of one whole pass of the wave — every crossing stretch declares it. */
const cycleOf = (segments: WaveSegment[]): number => transits(segments)[0]?.cycle ?? 0;

/** A line the wave timing can be compared by, one per stretch. */
const timingOf = (segments: WaveSegment[]): string[] =>
  segments.map(
    (segment) =>
      `${segmentKey(segment)} ${segment.mode} ${segment.start} ${segment.duration} ${segment.cycle}`,
  );

/** Values a scenario carries from a "remember" step to a later assertion. */
const remembered = new WeakMap<Page, Map<string, unknown>>();
const memoryOf = (page: Page): Map<string, unknown> =>
  remembered.get(page) ?? remembered.set(page, new Map()).get(page)!;

const nodeLocator = (page: Page, id: string) =>
  getEditorFrame(page).locator(`.react-flow__node[data-id="${id}"]`);

const edgeLocator = (page: Page, id: string) =>
  getEditorFrame(page).locator(`.react-flow__edge[data-id="${id}"]`);

/** Computed CSS value of a property on the first match — retried by the caller. */
const computed = (page: Page, selector: string, property: string): Promise<string> =>
  getEditorFrame(page)
    .locator(selector)
    .first()
    .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

const ringLineSelector = (id: string): string =>
  `.react-flow__node[data-id="${id}"] svg[data-status-ring] > rect`;

/** The stroked line of an edge: React Flow's base path, or a status edge's own path. */
const edgeLineSelector = (id: string): string =>
  `.react-flow__edge[data-id="${id}"] path:not([data-wave-track]):not([data-wave-layer])`;

// ── Which lines carry the wave ────────────────────────────────────────────

then(
  "the progress wave should cover {int} edge(s) and {int} ring(s)",
  async ({ page }, edges: number, rings: number) => {
    await expect
      .poll(async () => {
        const segments = await readWave(page);
        return {
          edges: segments.filter((segment) => segment.on === "edge").length,
          rings: segments.filter((segment) => segment.on === "node").length,
        };
      })
      .toEqual({ edges, rings });
  },
);

then(
  "the progress wave should run on the edge from {string} to {string}",
  async ({ page }, from: string, to: string) => {
    const segment = await waveOn(page, "edge", await edgeIdOf(page, from, to));
    expect(segment.mode).toBe("transit");
  },
);

/**
 * "No wave here" only means something once the wave is up elsewhere:
 * checked a moment too early, every edge and node is still bare.
 */
const waveIsDrawnSomewhere = (page: Page) =>
  waveWhere(page, "be drawn somewhere on the canvas", (all) => all.length > 0);

then(
  "the progress wave should NOT run on the edge from {string} to {string}",
  async ({ page }, from: string, to: string) => {
    await waveIsDrawnSomewhere(page);
    // Looking the edge up also proves it is on screen — otherwise "no wave" proves nothing.
    const edge = edgeLocator(page, await edgeIdOf(page, from, to));
    await expect(edge.locator(WAVE_STREAK)).toHaveCount(0);
  },
);

then("the progress wave should cross the ring of {string}", async ({ page }, title: string) => {
  const nodeId = await nodeIdOf(page, title);
  await waveWhere(page, `cross the ring of "${title}"`, (segments) => {
    return find(segments, "node", nodeId)?.mode === "transit";
  });
});

then("{string} should show a circling wave", async ({ page }, title: string) => {
  const nodeId = await nodeIdOf(page, title);
  await waveWhere(page, `circle "${title}"`, (segments) => {
    return find(segments, "node", nodeId)?.mode === "loop";
  });
});

then("{string} should show no wave", async ({ page }, title: string) => {
  await waveIsDrawnSomewhere(page);
  const node = nodeLocator(page, await nodeIdOf(page, title));
  await expect(node).toBeVisible();
  await expect(node.locator(WAVE_STREAK)).toHaveCount(0);
});

then("the editor should show no progress wave", async ({ page }) => {
  // Nothing to wait for here but the flow itself: once it is laid out and
  // on screen, a wave would have been drawn with it.
  await waitForLayoutSettled(page);
  await expect(getEditorFrame(page).locator(".react-flow__node").first()).toBeVisible();
  await expect(getEditorFrame(page).locator(WAVE_STREAK)).toHaveCount(0);
});

then(
  "the editor should show at least {int} circling wave(s)",
  async ({ page }, atLeast: number) => {
    await waveWhere(
      page,
      `circle at least ${atLeast} running nodes`,
      (segments) => loops(segments).length >= atLeast,
    );
  },
);

// ── When the wave is where ────────────────────────────────────────────────

then(
  "the wave should take the edge from {string} to {string} only after it has left the edge from {string} to {string}",
  async ({ page }, laterFrom: string, laterTo: string, earlierFrom: string, earlierTo: string) => {
    const laterId = await edgeIdOf(page, laterFrom, laterTo);
    const earlierId = await edgeIdOf(page, earlierFrom, earlierTo);
    await waveWhere(
      page,
      `take "${laterFrom}" → "${laterTo}" after leaving "${earlierFrom}" → "${earlierTo}"`,
      (all) => {
        const later = find(all, "edge", laterId);
        const earlier = find(all, "edge", earlierId);
        return !!later && !!earlier && later.start > segmentEnd(earlier) + TIME_TOLERANCE_S;
      },
    );
  },
);

then(
  "the wave should take the edge from {string} to {string} only after it has reached {string}",
  async ({ page }, from: string, to: string, title: string) => {
    const edgeId = await edgeIdOf(page, from, to);
    const nodeId = await nodeIdOf(page, title);
    await waveWhere(page, `take "${from}" → "${to}" after landing on "${title}"`, (all) => {
      const edge = find(all, "edge", edgeId);
      const node = find(all, "node", nodeId);
      return !!edge && !!node && edge.start > node.start + TIME_TOLERANCE_S;
    });
  },
);

then(
  "the wave should take the edges from {string} to {string} and from {string} to {string} at the same moment",
  async ({ page }, firstFrom: string, firstTo: string, secondFrom: string, secondTo: string) => {
    const firstId = await edgeIdOf(page, firstFrom, firstTo);
    const secondId = await edgeIdOf(page, secondFrom, secondTo);
    await waveWhere(page, `take both edges out of "${firstFrom}" together`, (all) => {
      const first = find(all, "edge", firstId);
      const second = find(all, "edge", secondId);
      return !!first && !!second && near(first.start, second.start, TIME_TOLERANCE_S);
    });
  },
);

then(
  "the wave should reach {string} before {string}",
  async ({ page }, sooner: string, later: string) => {
    const soonerId = await nodeIdOf(page, sooner);
    const laterId = await nodeIdOf(page, later);
    await waveWhere(page, `reach "${sooner}" before "${later}"`, (all) => {
      const first = find(all, "node", soonerId);
      const second = find(all, "node", laterId);
      return !!first && !!second && first.start + TIME_TOLERANCE_S < second.start;
    });
  },
);

then("each stretch of the wave should start when the previous one ends", async ({ page }) => {
  await waveWhere(page, "start each stretch as the previous one ends", (segments) => {
    const later = followers(segments);
    return later.length > 0 && later.every((segment) => previousOf(segment, segments));
  });
});

then("the wave should travel every stretch at the same speed", async ({ page }) => {
  await waveWhere(page, "travel every stretch at the same speed", (segments) => {
    const speeds = transits(segments).map((segment) => segment.length / segment.duration);
    const typical = [...speeds].sort((a, b) => a - b)[Math.floor(speeds.length / 2)];
    return speeds.length > 1 && speeds.every((speed) => near(speed / typical, 1, 0.04));
  });
});

then("each stretch of the wave should begin where the previous one ends", async ({ page }) => {
  await waveWhere(page, "begin each stretch where the previous one ends", (segments) => {
    const later = followers(segments);
    return (
      later.length > 0 &&
      later.every((segment) => {
        const previous = previousOf(segment, segments);
        return !!previous && distance(previous.to, segment.from) <= JOIN_TOLERANCE_PX;
      })
    );
  });
});

then(
  /^the wave should enter the ring of "([^"]+)" on the (left|right|top|bottom) and leave on the (left|right|top|bottom)$/,
  async ({ page }, title: string, enter: Side, leave: Side) => {
    await waitForLayoutSettled(page);
    const nodeId = await nodeIdOf(page, title);
    await expect
      .poll(async () => {
        const ring = find(await readWave(page), "node", nodeId);
        if (!ring) return null;
        return {
          enter: await ringSideOf(page, nodeId, ring.from),
          leave: await ringSideOf(page, nodeId, ring.to),
        };
      })
      .toEqual({ enter, leave });
  },
);

const hasWholeLaps = (ring: WaveSegment, cycle: number): boolean => {
  const laps = cycle / ring.duration;
  return laps >= 1 - 0.01 && near(laps, Math.round(laps), 0.01);
};

then(
  "the circling wave on {string} should complete a whole number of laps per cycle",
  async ({ page }, title: string) => {
    const nodeId = await nodeIdOf(page, title);
    await waveWhere(page, `lap "${title}" a whole number of times per cycle`, (segments) => {
      const ring = find(segments, "node", nodeId);
      return ring?.mode === "loop" && hasWholeLaps(ring, cycleOf(segments));
    });
  },
);

then("every circling wave should complete a whole number of laps per cycle", async ({ page }) => {
  await waveWhere(page, "lap every running node a whole number of times per cycle", (segments) => {
    const cycle = cycleOf(segments);
    return loops(segments).length > 0 && loops(segments).every((ring) => hasWholeLaps(ring, cycle));
  });
});

then(
  "the circling wave on {string} should pass its entry point as the wave arrives",
  async ({ page }, title: string) => {
    const nodeId = await nodeIdOf(page, title);
    await waveWhere(page, `arrive on "${title}" as its circling wave passes`, (segments) => {
      const ring = find(segments, "node", nodeId);
      const arriving = ring && previousOf(ring, segments);
      return (
        ring?.mode === "loop" && !!arriving && distance(arriving.to, ring.from) <= JOIN_TOLERANCE_PX
      );
    });
  },
);

then(
  "the circling wave on {string} should take at least {float} second(s) per lap",
  async ({ page }, title: string, seconds: number) => {
    const ring = await waveOn(page, "node", await nodeIdOf(page, title));
    expect(ring.mode).toBe("loop");
    expect(ring.duration).toBeGreaterThanOrEqual(seconds);
  },
);

then(
  "the wave should travel the edges faster than it circles {string}",
  async ({ page }, title: string) => {
    const nodeId = await nodeIdOf(page, title);
    await waveWhere(page, `cover the way to "${title}" faster than it circles it`, (segments) => {
      const ring = find(segments, "node", nodeId);
      const edges = transits(segments).filter((segment) => segment.on === "edge");
      if (ring?.mode !== "loop" || edges.length === 0) return false;
      const lapSpeed = ring.length / ring.duration;
      return edges.every((edge) => edge.length / edge.duration > lapSpeed * 1.5);
    });
  },
);

// ── What is actually drawn, frame by frame ────────────────────────────────

/** Float noise on the frame clock. */
const FRAME_CLOCK_TOLERANCE_S = 0.002;
/** Watch a little longer than a cycle, so a stretch lit when we start is seen lighting up again. */
const WATCH_MARGIN_S = 1.2;

then("every stretch of the wave should light up at its scheduled moment", async ({ page }) => {
  const segments = await waveWhere(page, "be drawn", (all) => transits(all).length > 0);
  const cycle = cycleOf(segments);
  const lit = lightUps(await watchWave(page, cycle + WATCH_MARGIN_S));

  for (const segment of transits(segments)) {
    const moments = lit.get(segmentKey(segment)) ?? [];
    expect(moments, `${segmentKey(segment)} never lit up`).not.toHaveLength(0);
    for (const moment of moments) {
      // How long after its scheduled start it was first seen lit — taken
      // round the clock, so lighting up *early* shows as almost a whole cycle.
      const late = (((moment.at - segment.start) % cycle) + cycle) % cycle;
      expect(
        late,
        `${segmentKey(segment)} lit up ${late.toFixed(3)}s after its start, ` +
          `outside the ${moment.window.toFixed(3)}s the frames around it allow`,
      ).toBeLessThanOrEqual(moment.window + FRAME_CLOCK_TOLERANCE_S);
    }
  }
});

then("the lit stretches of the wave should always be neighbours on the path", async ({ page }) => {
  const segments = await waveWhere(page, "be drawn", (all) => transits(all).length > 0);
  const order = transits(segments).map(segmentKey);
  const frames = await watchWave(page, cycleOf(segments) + WATCH_MARGIN_S);

  const litTogether = frames
    .map((frame) => frame.drawn.map((key) => order.indexOf(key)).filter((index) => index >= 0))
    .filter((indexes) => indexes.length > 0);
  expect(litTogether.length, "the wave was never seen on a crossing stretch").toBeGreaterThan(0);
  for (const indexes of litTogether) {
    const span = Math.max(...indexes) - Math.min(...indexes) + 1;
    expect(span, `stretches ${indexes.join(", ")} were lit at once`).toBe(indexes.length);
  }
});

when("I remember the wave", async ({ page }) => {
  const segments = await waveWhere(page, "be drawn", (all) => all.length > 0);
  memoryOf(page).set("timing", timingOf(segments));
  await markWave(page);
});

then("the wave timing should be unchanged", async ({ page }) => {
  await expect
    .poll(async () => timingOf(await readWave(page)))
    .toEqual(memoryOf(page).get("timing"));
});

then("the wave should have carried on without being rebuilt", async ({ page }) => {
  // Every stretch on the canvas is still the very element that was marked:
  // none was torn down and drawn afresh, which would show as a flicker.
  const expected = (memoryOf(page).get("timing") as string[]).length;
  await expect.poll(() => markedWave(page)).toEqual({ streaks: expected, marked: expected });
});

// ── How the wave looks ────────────────────────────────────────────────────

then("every stretch of the wave should have a glow, a body and a core", async ({ page }) => {
  const segments = await waveWhere(page, "be drawn", (all) => all.length > 0);
  for (const segment of segments) {
    expect(segment.layers, segmentKey(segment)).toEqual(["halo", "body", "core"]);
  }
});

then(
  "the wave on the ring of {string} should be drawn in the colour of that ring",
  async ({ page }, title: string) => {
    const nodeId = await nodeIdOf(page, title);
    const segment = await waveOn(page, "node", nodeId);
    expect(segment.color).toBe(await computed(page, ringLineSelector(nodeId), "stroke"));
  },
);

then(
  "the wave on the edge from {string} to {string} should be drawn in the colour of that edge",
  async ({ page }, from: string, to: string) => {
    const edgeId = await edgeIdOf(page, from, to);
    const segment = await waveOn(page, "edge", edgeId);
    expect(segment.color).toBe(await computed(page, edgeLineSelector(edgeId), "stroke"));
  },
);

then(
  "the wave on the edge from {string} to {string} should be drawn in the colour of the ring of {string}",
  async ({ page }, from: string, to: string, title: string) => {
    const segment = await waveOn(page, "edge", await edgeIdOf(page, from, to));
    const ringLine = ringLineSelector(await nodeIdOf(page, title));
    expect(segment.color).toBe(await computed(page, ringLine, "stroke"));
  },
);

/** Long enough for the swell to pass any point of a ring: one lap or crossing, plus its own length. */
const passingTime = (ring: WaveSegment): number => ring.duration + 2;

then(
  "the wave on the ring of {string} should swell to about {int} pixels wide",
  async ({ page }, title: string, pixels: number) => {
    const nodeId = await nodeIdOf(page, title);
    const ring = await waveOn(page, "node", nodeId);
    const swell = await measureSwell(page, nodeId, passingTime(ring));
    expect(Math.abs(swell.width - pixels), `swell was ${swell.width}px wide`).toBeLessThanOrEqual(
      1,
    );
  },
);

then(
  "the wave on the ring of {string} should swell equally inside and outside the ring line",
  async ({ page }, title: string) => {
    const nodeId = await nodeIdOf(page, title);
    const ring = await waveOn(page, "node", nodeId);
    const swell = await measureSwell(page, nodeId, passingTime(ring));
    expect(swell.outward, "the swell should reach outside the ring line").toBeGreaterThan(2);
    expect(Math.abs(swell.outward - swell.inward)).toBeLessThanOrEqual(0.75);
  },
);

then("the ring of {string} should not clip its wave", async ({ page }, title: string) => {
  const nodeId = await nodeIdOf(page, title);
  await expect
    .poll(() =>
      computed(page, `.react-flow__node[data-id="${nodeId}"] svg[data-status-ring]`, "overflow"),
    )
    .toBe("visible");
});

/** A ring line may sit this much off-centre on its node, in flow px — sub-pixel rounding. */
const RING_CENTRING_TOLERANCE_PX = 0.5;

then("the ring of {string} should sit evenly on its node", async ({ page }, title: string) => {
  const nodeId = await nodeIdOf(page, title);
  await expect(getEditorFrame(page).locator(ringLineSelector(nodeId))).toBeVisible();
  await expect
    .poll(async () => {
      const gaps = await ringGaps(page, nodeId);
      return {
        sideways: Math.abs(gaps.left - gaps.right) <= RING_CENTRING_TOLERANCE_PX,
        upAndDown: Math.abs(gaps.top - gaps.bottom) <= RING_CENTRING_TOLERANCE_PX,
      };
    })
    .toEqual({ sideways: true, upAndDown: true });
});

then(
  /^the wave core on the ring of "([^"]+)" should be (darker|brighter) than its body$/,
  async ({ page }, title: string, expected: "darker" | "brighter") => {
    const nodeId = await nodeIdOf(page, title);
    await waveOn(page, "node", nodeId);
    await expect
      .poll(async () => {
        const core = await layerBrightness(page, "node", nodeId, "core");
        const body = await layerBrightness(page, "node", nodeId, "body");
        // A clear difference, not a rounding accident.
        if (Math.abs(core - body) < 0.05) return "the same";
        return core < body ? "darker" : "brighter";
      })
      .toBe(expected);
  },
);

then(
  /^the wave glow on the ring of "([^"]+)" should be (softened|at full strength)$/,
  async ({ page }, title: string, expected: "softened" | "at full strength") => {
    const nodeId = await nodeIdOf(page, title);
    await waveOn(page, "node", nodeId);
    await expect
      .poll(async () => {
        const strength = Number(
          await computed(
            page,
            `.react-flow__node[data-id="${nodeId}"] [data-wave-layer="halo"]`,
            "fill-opacity",
          ),
        );
        return strength >= 1 ? "at full strength" : "softened";
      })
      .toBe(expected);
  },
);

// ── Marching dashes on edges ──────────────────────────────────────────────

then(
  /^the dashes on the edge from "([^"]+)" to "([^"]+)" should be (marching|still)$/,
  async ({ page }, from: string, to: string, expected: "marching" | "still") => {
    const line = edgeLineSelector(await edgeIdOf(page, from, to));
    await expect
      .poll(async () =>
        (await computed(page, line, "animation-name")) === "none" ? "still" : "marching",
      )
      .toBe(expected);
  },
);

// ── Controls and preferences ──────────────────────────────────────────────
//
// Every control below lives in the canvas's View options menu; each step
// opens the menu, works in it, and closes it again.

/** The slider's thumb — the element that carries its name and value for assistive tech. */
const waveSizeSlider = (menu: Locator) => menu.getByRole("slider", { name: "Wave size" });

/** The "Wave animation" switch — checked while the animation is switched on. */
const animationSwitch = (menu: Locator) =>
  menu.getByRole("switch", { name: "Wave animation", exact: true });

when(/^I turn the wave animation (off|on)$/, async ({ page }, state: string) => {
  await inViewMenu(page, async (menu) => {
    const toggle = animationSwitch(menu);
    const wanted = state === "on" ? "true" : "false";
    if ((await toggle.getAttribute("aria-checked")) !== wanted) await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", wanted);
  });
});

then("the wave size should read {string}", async ({ page }, text: string) => {
  await inViewMenu(page, async (menu) => {
    // What a screen reader announces, and what is printed next to the slider.
    await expect(waveSizeSlider(menu)).toHaveAttribute("aria-valuetext", text);
    await expect(menu.locator("[data-slider-readout]").filter({ hasText: "%" })).toHaveText(text);
  });
});

/**
 * Presses `key` on the wave-size slider. Its settings are disabled while a
 * layout pass is in flight, and a key press on a disabled slider is
 * silently dropped — so wait until it is live.
 */
async function pressOnWaveSizeSlider(page: Page, key: string) {
  await waitForLayoutSettled(page);
  await inViewMenu(page, async (menu) => {
    await expect(waveSizeSlider(menu)).not.toHaveAttribute("data-disabled", "");
    await waveSizeSlider(menu).focus();
    await waveSizeSlider(menu).press(key);
  });
}

when(/^I set the wave size slider to its (maximum|minimum)$/, async ({ page }, end: string) => {
  // Home / End jump a slider to its ends.
  await pressOnWaveSizeSlider(page, end === "maximum" ? "End" : "Home");
});

when("I nudge the wave size slider up one step", async ({ page }) => {
  await pressOnWaveSizeSlider(page, "ArrowRight");
});

/** How far off the exact middle the thumb may sit, in px — sub-pixel layout rounding. */
const SLIDER_CENTRING_TOLERANCE_PX = 1;

then("the wave size slider should rest in the middle of its track", async ({ page }) => {
  await inViewMenu(page, async (menu) => {
    await expect
      .poll(() =>
        waveSizeSlider(menu).evaluate((thumb) => {
          // The thumb sits in a positioning wrapper inside the slider's track.
          const track = thumb.parentElement!.parentElement!.getBoundingClientRect();
          const box = thumb.getBoundingClientRect();
          return Math.abs(box.left + box.width / 2 - (track.left + track.width / 2));
        }),
      )
      .toBeLessThanOrEqual(SLIDER_CENTRING_TOLERANCE_PX);
  });
});

then(/^the wave size slider should be (enabled|disabled)$/, async ({ page }, state: string) => {
  await inViewMenu(page, async (menu) => {
    if (state === "disabled") {
      await expect(waveSizeSlider(menu)).toHaveAttribute("data-disabled", "");
    } else {
      await expect(waveSizeSlider(menu)).not.toHaveAttribute("data-disabled", "");
    }
  });
});

/** Scenario wording → how the switch marks the reason, and what the note under it says. */
const ANIMATION_HOLDS = {
  "because too many nodes are running": { mark: "busy", says: "too many nodes are running" },
  "for reduced motion": { mark: "reduced-motion", says: "reduced motion" },
} as const;

then(
  /^the animation toggle should explain that the animation is paused (because too many nodes are running|for reduced motion)$/,
  async ({ page }, reason: keyof typeof ANIMATION_HOLDS) => {
    const { mark, says } = ANIMATION_HOLDS[reason];
    await inViewMenu(page, async (menu) => {
      const toggle = animationSwitch(menu);
      // Still switched on — it is held still, not turned off.
      await expect(toggle).toHaveAttribute("aria-checked", "true");
      await expect(toggle).toHaveAttribute("data-animation-paused", mark);
      // The reason is written under the switch, and is its description.
      await expect(toggle).toHaveAccessibleDescription(/^Paused —/);
      await expect(toggle).toHaveAccessibleDescription(new RegExp(says));
    });
  },
);

then("the animation toggle should not say the animation is paused", async ({ page }) => {
  await waveIsDrawnSomewhere(page);
  await inViewMenu(page, async (menu) => {
    await expect(animationSwitch(menu)).not.toHaveAttribute("data-animation-paused", /.+/);
    await expect(menu.getByText(/^Paused —/)).toHaveCount(0);
  });
});

/** Where React Flow placed a node — its inline `transform`, in flow coordinates. */
const placementOf = (page: Page, nodeId: string): Promise<string> =>
  nodeLocator(page, nodeId).evaluate((node) => (node as HTMLElement).style.transform);

when("I remember where {string} is", async ({ page }, title: string) => {
  await waitForLayoutSettled(page);
  memoryOf(page).set(`placement:${title}`, await placementOf(page, await nodeIdOf(page, title)));
});

then("{string} should not have moved", async ({ page }, title: string) => {
  await waitForLayoutSettled(page);
  expect(await placementOf(page, await nodeIdOf(page, title))).toBe(
    memoryOf(page).get(`placement:${title}`),
  );
});

given("the user prefers reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

when("the user starts preferring reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

when("the user stops preferring reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

// ── Layouts ───────────────────────────────────────────────────────────────

/**
 * A rounded end of the swell can reach this far back past the point
 * where the wave starts, in flow px — half the swell's fattest width at
 * its default size (about 3 px), and a pixel for rounding.
 */
const ROUND_END_PX = 4;

then(
  "the wave on the edge from {string} to {string} should stay outside {string}",
  async ({ page }, from: string, to: string, title: string) => {
    const edgeId = await edgeIdOf(page, from, to);
    const nodeId = await nodeIdOf(page, title);
    const segment = await waveOn(page, "edge", edgeId);
    const seen = await watchIntrusion(
      page,
      edgeId,
      `.react-flow__node[data-id="${nodeId}"]`,
      segment.cycle + WATCH_MARGIN_S,
    );
    expect(seen.framesDrawn, `the wave was never drawn on "${from}" → "${to}"`).toBeGreaterThan(0);
    expect(seen.deepest).toBeLessThanOrEqual(ROUND_END_PX);
  },
);

then(
  "the wave on the edge from {string} to {string} should start on the ring of {string}",
  async ({ page }, from: string, to: string, title: string) => {
    const edgeId = await edgeIdOf(page, from, to);
    const segment = await waveOn(page, "edge", edgeId);
    const seen = await watchIntrusion(
      page,
      edgeId,
      ringLineSelector(await nodeIdOf(page, title)),
      segment.cycle + WATCH_MARGIN_S,
    );
    expect(seen.framesDrawn, `the wave was never drawn on "${from}" → "${to}"`).toBeGreaterThan(0);
    // Half as much again: this example draws the wave at its biggest, 150%.
    expect(seen.deepest).toBeLessThanOrEqual(ROUND_END_PX * 1.5);
  },
);

then("the edge routing should be {string}", async ({ page }, routing: string) => {
  // The View menu's "Edge routing" group presses the current strategy.
  await inViewMenu(page, async (menu) => {
    const group = menu.getByRole("group", { name: "Edge routing", exact: true });
    await expect(group.getByRole("button", { pressed: true })).toHaveText(routing);
  });
});
