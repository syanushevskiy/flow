# Performance Audit — Flow Editor

> Unified Tiger Team report. Seven independent analyses (Architect, Senior Dev, Fluency,
> Team Lead, QA, Contrarian, Product), one synthesis. Each finding cites `file:line`,
> a fix, **Severity**, and **Effort** (S/M/L).
>
> **Status:** analysis only — nothing in this report has been implemented or committed.
> Already handled and intentionally **not** re-flagged: the render gate
> (`packages/editor/src/stores/render-gate.store.ts`, nodes mount once at final ELK
> geometry — verified 2→1 distinct geometries per node), the lazy `elkjs` import, the
> `cometAnimation` config knob, and the WAAPI comet rewrite.

---

## TL;DR — the reality check first

Ren (Contrarian) is right and the rest of the team's findings should be read through this lens:

> **This app is almost certainly NOT slow for real flows (10–50 nodes).** The stress
> tests (200–1230 synthetic nodes) exist _because_ normal usage is fine. There is exactly
> **one** cost the codebase itself documents as multi-second, and it dwarfs everything
> else: **ELK layout runs synchronously on the main thread.** Fix that, optionally turn on
> virtualization, **profile to confirm**, and ignore the micro-optimizations until a trace
> says otherwise.

So the recommendations are tiered: **Tier 1** is worth doing largely unconditionally;
**Tier 2/3** are real but should be **gated behind a profile** of a realistic flow, not
done speculatively.

---

## Top of the convergence — what multiple agents independently flagged

| #     | Finding                                                                                                                  | Flagged by                | Sev      | Effort |
| ----- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------- | -------- | ------ |
| **1** | **ELK layout is synchronous on the main thread** → multi-second frozen tab                                               | Ren, Katya, Sasha, Morgan | **High** | **M**  |
| **2** | **No viewport virtualization** (`onlyRenderVisibleElements` absent)                                                      | Katya, Ren, Morgan        | **High** | **S**  |
| **3** | **Every edge animates unconditionally** (marching-ants `stroke-dasharray` on all edges)                                  | Katya                     | **High** | **S**  |
| **4** | **Spacing slider re-runs full ELK per tick** (no debounce)                                                               | Katya, Morgan, Alexei     | **High** | **S**  |
| **5** | **No `React.memo` on node/edge components + churning context values**                                                    | Dmitri, Alexei, Ren       | **High** | **M**  |
| **6** | **Volatile per-node churn (drag/selection) flows into graph-wide derivations** (dirty fingerprint, `deriveProgressWave`) | Alexei, Vlad, Dmitri      | **High** | **M**  |

---

## Tier 1 — Do these (high impact, contained blast radius)

### T1.1 — Move ELK off the main thread (Web Worker)

**`packages/core/src/transformations/elk-layout.ts:168` / `:251`** — `new ELK()` with no
`workerUrl`/`workerFactory` runs the layered algorithm **synchronously**; `await elk.layout()`
wraps blocking CPU work. The team's own `stress-test.ts:55` admits _"expect a multi-second
initial layout"_ — i.e. a multi-second frozen, unresponsive tab. This is the single worst UX
event in the app and scales superlinearly with node count.
**Fix:** use `elkjs/lib/elk-worker.min.js` via `new ELK({ workerUrl /* or workerFactory */ })`.
The call sites in `use-layout-engine.ts` already `await` a Promise and the race-token guard
(`use-layout-engine.ts:116`) keeps working unchanged — drop-in plus a worker-asset build wiring.
The render gate + `data-layout-pending` + "Loading flow…" iris already exist to cover a live,
responsive loading state instead of a frozen one. **Severity: High · Effort: M.**
**This is the highest-ROI action in the whole report.**

### T1.2 — Turn on `onlyRenderVisibleElements`

**`packages/editor/src/components/flow-canvas.tsx:81`** — `<ReactFlow>` keeps **every** node
subtree (card, header, fold SVG, status tag, actions footer, handles) and **every** edge path
mounted regardless of viewport. The render gate only fixes _mount-once_; it does nothing for
steady-state paint/hit-test. At 200 nodes that's the whole graph live; at 2000 it's a frozen
tab on pan.
**Fix:** set `onlyRenderVisibleElements` on `<ReactFlow>`. `updateNodeInternals`
(`use-layout-engine.ts:128`) already re-measures handles, so nodes scrolled into view correct
themselves. Validate fitView/minimap. **Severity: High · Effort: S.**

### T1.3 — Stop animating every edge unconditionally

**`flow-canvas.tsx:87`** (`defaultEdgeOptions={{ type: "animated" }}`) +
**`animated-edge.tsx:8`** apply `animate-[flowEdgeDash_0.5s_linear_infinite]` to **every** edge.
`stroke-dasharray` is not compositor-friendly → SVG repaint every frame, for all ~200+ edges,
forever. `cometAnimation` does **not** gate this.
**Fix:** only animate edges on the running path (you already derive `edgeWave`), or gate the
dash class behind `cometAnimation`; default static edges to a plain `<BaseEdge>`.
**Severity: High · Effort: S.**
**Resolved (progress-wave redesign):** every dashed edge type — default, running and failed —
marches only while the canvas is animating (`useCanvasAnimated`: the `cometAnimation` toggle is
on and the wave is not `saturated`), and never under `prefers-reduced-motion`.

### T1.4 — Debounce the spacing slider's re-layout

**`use-layout-controls.ts:98-118`** fires `runLayout("prefs-change")` on **every** slider tick;
each tick re-runs full ELK (main-thread, T1.1) + rebuilds the whole graph (T3.3). The slider
"fights your finger" on large flows (Morgan #2).
**Fix:** debounce/trailing-settle the spacing-driven `runLayout` (~150ms), so a drag fires one
layout on pause/release, not N. **Severity: High (large flows) · Effort: S.**

---

## Tier 2 — Re-render hygiene (cheap, but profile-gate per Ren)

> Ren's caveat: the render gate already removed the expensive _mount_ thrash; React
> reconciling unchanged `BaseNode`s is cheap next to a 2s ELK freeze. Do these for scale and
> cleanliness, but they are **#5+, not the headline** — confirm with a React Profiler trace
> that commits exceed a frame before investing.

### T2.1 — Memoize node/edge components **and** stabilize the contexts they consume

Not one flow-node/edge component is wrapped in `React.memo` (only `CometSvg` was — since
replaced by the memoised `WaveStreak`) —
`create-flow-node.tsx:76`, `subflow-node.tsx:30`, `animated-edge.tsx:10`,
`create-status-edge.tsx:26`. **But** `memo` is inert until the context values stop churning:

- `flow-canvas.tsx:75-78` — `AppendixContext` value `{enabledFor, onToggle}` and
  `FlowRenderPrefs` `{cometAnimation}` are **fresh object literals every render** → all
  consumers re-render on every selection/drag/viewport tick.
- `use-node-action-callbacks.ts:15` — `NodeActionContext` is `useMemo`'d on `[…, editMode]`,
  and `editMode` carries `editingNodeId`/`editingField`, so **one** node entering title-edit
  re-renders **all 200** nodes.
  **Fix:** `memo` the node/edge factory outputs; `useMemo` the appendix + prefs context values;
  split the volatile editing state out of `NodeActionContext` into its own light context/selector.
  Do **both halves** — memo without context stabilization is wasted. **Severity: High · Effort: M.**
  _(Dmitri #1-3, Alexei #2-3, #7)_

### T2.2 — Keep volatile churn out of graph-wide derivations

- **`flow.store.ts:77-87` `getIsDirty`/`fingerprint`** `JSON.stringify`s the whole graph
  **twice per render** of `useDiscardChanges` (`use-discard-changes.ts:18`), and `position` is
  **not** in `VOLATILE_NODE_FIELDS` — so every drag tick dirties and re-stringifies ~200 objects
  twice. The "not a hot loop" comment is wrong under drag.
  **Fix:** cache the pristine fingerprint at `capturePristine`; compute dirtiness on
  `onNodeDragStop`, not per `applyNodeChanges`; or use a structural revision counter.
- **`use-progress-wave.ts:17`** memo-keys on `[snap.nodes, snap.edges]`; under valtio **any**
  node mutation (drag/selection) yields new proxies → re-runs `deriveProgressWave` **and**
  returns a new `ProgressWave` identity → **every node and edge re-renders** on a single
  selection click. Widest cascade in the codebase.
  **Fix:** key the memo on a cheap _topology signature_ (ids + status + edge endpoints), or
  compute the wave once in the layout engine alongside ELK and store it.
  **Severity: High · Effort: M.** _(Alexei #1-2, Vlad #2, Dmitri #7)_
  **Resolved (progress-wave redesign):** `useProgressWave` still re-derives (cheap), but hands
  out the previous `ProgressWave` object while the result is unchanged (`isSameProgressWave`),
  and its inputs read only committed layout (measured heights, ELK routing) — never live
  positions — so a selection click or a drag tick no longer re-renders the canvas.

### T2.3 — Move `viewport` off the `flowState` proxy

**`flow.store.ts:291` + `use-flow-canvas.ts:42`** — `onViewportChange` writes
`flowState.viewport` every pan/zoom frame, and `FlowCanvasInner` subscribes to `nodes`+`edges`+
`viewport` on the same proxy → the whole provider stack re-renders every frame of a drag.
**Fix:** put `viewport` in its own valtio store (or a ref). **Severity: Med · Effort: S.**
_(Katya #5, Alexei #3)_

### T2.4 — `tokenizeSql`: sticky regex + memoize the call site

**`tokenize-sql.ts:124-148`** does `source.slice(i)` **every iteration** → `O(L·T)` substring
copying, and **`node-appendix-list.tsx:33`** calls it **inline in render** (no memo) → the whole
quadratic re-runs on every render of any SQL-appendix node. Lands squarely on the SQL-heavy
stress test.
**Fix:** sticky regexes (`/…/y` + `lastIndex`) to scan in place (O(L)); `useMemo` the token
array on `[value]`. **Severity: Med · Effort: S.** _(Vlad #7 — "biggest algorithmic win")_

### T2.5 — Extract appendix entries once, not per-render-and-per-layout

`extractAppendixEntries` (`Object.values(...).filter(...)`, full data-bag scan) runs:
unconditionally per `BaseNode` render (`base-node.tsx:123`, even when the appendix is disabled),
**and** per node per layout in `computeAppendixBounds`/`computeRingBounds`
(`node-appendix.utils.ts`, `layout-overrides.ts:53`), **and** again in the renderer
(`NodeAppendixList`).
**Fix:** extract once in `enrichNodeData`/flatten (stash on `data`), or memoize per `data`
identity; gate the render-side `appendixContent` build behind `appendixEnabledForNode`.
**Severity: Med · Effort: S–M.** _(Alexei #4, Dmitri #5, Vlad #4)_

---

## Tier 3 — Scale & allocation cleanup

### T3.1 — Drop the per-node `ResizeObserver`

**`hooks/use-base-node.ts:27-38`** creates a `ResizeObserver` + a `useState` per ring-bearing
node (most of them). O(n) observers + a re-render storm on any reflow (font load, dark-mode).
**Fix:** node height is effectively known at layout time (`NODE_HEIGHT` + appendix override) —
derive ring height from that data instead of measuring; or only observe when an appendix is open.
**Severity: Med · Effort: M.** _(Katya #3)_

### T3.2 — Cap the always-on ring-wave overlay by `maxAnimatedPaths`

**`status-ring.tsx:108-118`** renders a second, always-running `animate-[ringWave…]` `<rect>`
(`stroke-dasharray` repaint) for **every** running node — **not** capped by
`deriveProgressWave`'s `maxAnimatedPaths` (`derive-progress-wave.ts:79`). 100 running nodes =
100 perpetual dasharray repaints even when comets are escape-hatched off.
**Fix:** only render the ring-wave rect for nodes actually in `nodeWave`. **Severity: Med · Effort: S.**
_(Katya #4)_
**Resolved (progress-wave redesign):** past `maxAnimatedPaths` the derived wave is
`saturated`, and `StatusRing` then holds the running loops still as well — as do the marching
dashes on edges and the one-shot ring effects. The wave itself is no longer a per-element
CSS/WAAPI animation: every streak is driven by one shared `requestAnimationFrame` loop, which
runs only while a streak is mounted and writes to the DOM only for the streaks the swell is
currently on. Wave timing reaches a ring through context read _in the ring_, so a change to
the wave re-renders rings, not the nodes around them.

### T3.3 — Preserve node/edge identity when layout is unchanged

**`flow.store.ts:183-206`** `setNodePositions`/`setEdgeRoutings` rebuild **every** node/edge
with fresh identities on every layout pass (incl. each prefs/spacing tick) → React Flow
reconciles the entire graph even for unmoved nodes.
**Fix:** return the same object when `position`/routing is unchanged. **Severity: Med · Effort: S.**
_(Alexei #6)_

### T3.4 — Micro-allocations on the layout path

- **`layout-overrides.ts:19-27` `mergeOverrides`** builds 5 throwaway collections + double
  lookups, twice per layout → single-pass `new Map(a); for (…of b) out.set(…)`. _(Vlad #3)_
- **`elk-layout.ts:199-274`** fetches each per-node override Map up to 6× across two full passes
  → read once into locals. Dwarfed by ELK itself, so **Low**. _(Vlad #6)_
- **`derive-progress-wave.ts:147-177` `isRingBearing`** runs 2 regex `.test()` per predecessor
  visit; precompute a `Map<id, boolean>` once and swap the regexes for `Set` membership.
  **Med · S.** _(Vlad #1)_
  **Resolved (progress-wave redesign):** `isRingBearing` is gone. The caller hands the
  derivation each node's ring (`{ id, ring? }`), which it reads from one `Map`; every node is
  routed once, and each length is looked up once and only for what the wave travels.

---

## Measurement & regression guards (Sasha — parallel track)

The `render-once.feature` MutationObserver is the right instinct but it's the **only** perf
guard and is threshold-free. All of these read existing event-based signals
(`data-layout-pending`, the render-gate flips, `FLOW_DATA_LOADED`, `data-wave-streak` — the
progress wave's marker since its redesign, formerly `data-comet-particle`) — no sleeps. Only source change needed is three `performance.mark` calls.

1. **ELK duration budget** on the stress test — `performance.mark`/`measure` around
   `elk.layout()` (`elk-layout.ts:251`), assert `< ELK_BUDGET_MS`. **High · M.**
2. **Time-to-first-node** — mark `resetRenderGate` (received) → `setLayoutReady` (revealed) in
   `render-gate.store.ts`; quantifies the render-gate's deliberate latency cost. **High · M.**
3. **Commit-count guard** — extend `render-once.ts`: add a `__geoCommits` counter alongside the
   distinct-transform Set; assert `≤ 2 commits/node`. Catches "same transform written N times,"
   which the current Set can't see. **Cheapest high-value add. High · S.**
4. **DOM budget** — count `.react-flow__node` and `[data-wave-streak]` on the stress test;
   canary for a virtualization regression. (The wave no longer has particles: each streak is
   three paths.) **Med · S.**
5. **FPS / long-task budget** while the progress wave runs (PerformanceObserver `longtask`
   in-iframe, or CDP). The wave is drawn on the main thread now — one shared
   `requestAnimationFrame` loop rewriting path outlines — so this is the budget that matters:
   run with `cometAnimation` on vs off and assert the delta. **Med · L.**
6. **Heap / detached-node guard** across flow switches (reuse `render-once.feature:24`) —
   verifies the wave clock drops its listeners (each streak unsubscribes on unmount; the loop
   stops with the last one); assert node count returns to baseline after each switch.
   **Med · M.**
7. **Centralize budgets** in `e2e/perf-budgets.ts`; run perf specs as a separate Playwright
   project with **`retries: 0`** + `workers: 1` (CI's `retries: 2` + parallel contexts skew
   timing). **Med · S.**

**First guard to add:** the commit-count extension to `render-once.ts` (#3).

---

## Perceived performance (Morgan — what users actually feel)

Ranked by sting, independent of profiler numbers:

1. **The 2s subflow-drill wait** (`use-playground-controls.ts:18`, currently a host simulation) —
   feels stuck. Trim to ~600–800ms, give the iris motion, and start feedback <100ms on click. **High.**
2. **Spacing-slider stutter** on big flows (T1.4) — the app fighting your finger. **High.**
3. **Frozen tab on large-flow load/switch** (T1.1) — a frozen UI reads as _broken_, worse than
   slow-but-alive. **High.**
4. **Comet/wave as a constant background tax** (T1.3/T3.2) — makes pan/zoom feel heavy. **Med.**
5. **Pan/zoom smoothness** on large flows (T1.2) — the most tactile interaction; jank here makes
   the whole app feel cheap. **Med-High.**
6. **Direction toggle** disables the toolbar mid-layout — reads as "busy/stuck." **Med.**
7. **Cold start** — show the shell (canvas/toolbar/search) instantly with a calm empty state. **Med.**

> "What users would thank us for first: kill the dead-feeling 2s subflow wait and make the
> spacing slider smooth."

---

## Don't bother (Ren — premature optimization traps)

- **The 2-rAF deferrals** (`use-layout-engine.ts:23`, `use-flow-transition.ts:35`) — deliberate
  measurement sequencing, ~32ms once per load; collapsing them saves 16ms while the real cost is
  a 2000ms ELK freeze on the same load. Touching them reintroduces the stale-bbox jump.
- **The iframe postMessage bridge** (`sync-from-iframe.action.ts`) — runs once per load, a handful
  of store writes; not a hot path. The `SUBFLOW_SIMULATED_LATENCY_MS = 2000` is **intentional test
  scaffolding**, not a real cost.
- **Shrinking the comet tail further** — already cut 16→6; particles are off-thread. The cost is the
  _number of simultaneously-mounted comets_ (fix via virtualization T1.2), not tail length.
- **`structuredClone` in stress-test builders** — module-load fixture construction, never in the
  runtime path.

---

## Suggested sequencing

1. **Profile first** (Ren's plan): DevTools Performance trace of a document-load on a _realistic_
   30-node flow **and** the stress test; wrap `elk.layout()` in `performance.now()` deltas. Confirm
   the realistic case is fast and size the worker win. _Don't optimize a non-problem._
2. **Tier 1** — ELK worker (T1.1), `onlyRenderVisibleElements` (T1.2), conditional edge animation
   (T1.3), debounce spacing (T1.4). These are the user-visible wins.
3. **Sasha #1–#3** — land the ELK-duration, TTFN, and commit-count guards so Tier 1 gains are
   measured and locked.
4. **Tier 2** — only if the profiler shows commits exceeding a frame on real flows.
5. **Tier 3 + remaining guards** — scale hardening for the 1000+ node future.

---

### Appendix — agent transcripts

Findings synthesized from seven independent Tiger Team agents (Alexei/Architect,
Dmitri/Senior Dev, Vlad/Fluency, Katya/Team Lead, Sasha/QA, Ren/Contrarian, Morgan/Product).
Each is resumable for deeper dives on its dimension.
