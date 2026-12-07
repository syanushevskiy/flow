# Architecture

> See also: [Microfrontend Architecture](./microfrontend-architecture.md) — a Confluence-ready deep-dive into the microfrontend pattern, iframe communication, and deployment model with full diagrams.

## Overview

**Flow** is a pnpm monorepo for an enterprise banking flow editor built on the **microfrontend** pattern. The editor runs inside an **iframe** — a fully isolated browsing context. Host applications embed it using the `com.db.tws.xsight.flow.client` library and communicate exclusively via `postMessage`. The codebase uses React 19, TypeScript (strict), shadcn/ui, Tailwind CSS v4, and Valtio.

### High-Level System Diagram

![System overview: host app, iframe boundary, and editor microfrontend](./diagrams/architecture-system-overview.drawio.svg)

> **Editable source:** [`architecture-system-overview.drawio`](./diagrams/architecture-system-overview.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

---

## Project Structure

```
flow/
├── apps/
│   └── main/                  # Iframe editor app (React + Vite)
├── packages/
│   ├── api/                   # Types and interfaces only — the contract between host and iframe
│   ├── client/                # Host-side library — FlowProvider, FlowEditor, useFlow()
│   ├── core/                  # Core domain models, types, pure transformation functions
│   ├── components/            # Shared UI component library (shadcn/ui + Tailwind)
│   ├── editor/                # Editor internals — stores, services, providers, UI components
│   ├── flow-schema/           # Zod schemas — runtime validation of FlowData/FlowDocument
│   ├── flow-fetch/            # HTTP loader — fetches + validates FlowData from a URL
│   ├── valtio-logger/         # Dev-only logging utilities for valtio stores
│   ├── flow-data-examples/       # Hardcoded FlowData examples for testing and playground
│   └── playground/            # 3rd-party host app simulator
├── doc/
│   ├── architecture.md        # This file
│   ├── microfrontend-architecture.md  # Confluence-ready microfrontend deep-dive
│   ├── cross-iframe-architecture.md
│   └── guidelines.md          # Development guidelines
├── pnpm-workspace.yaml
├── package.json               # Root package.json (workspace scripts, shared devDependencies)
├── tsconfig.base.json         # Shared TypeScript configuration
├── tailwind.config.ts         # Shared Tailwind configuration
└── .npmrc
```

---

## Package Descriptions

### `packages/api` — Contract Types (no runtime code)

Pure TypeScript types and interfaces defining the communication contract between host apps and the iframe editor. Has **zero runtime dependencies** — only type exports.

- **`FlowMessage`** — the host→iframe message union: `FlowDataMessage` (`FLOW_DATA`, a full `FlowDocument` push that re-runs layout) | `ExecutionStateMessage` (`EXECUTION_STATE`, a live execution overlay repaint that never touches layout).
- **`FlowData`** — `{ nodes: FlowNode[], edges: FlowEdge[], viewport?: Viewport, mode?: FlowMode }` — the core data structure hosts send to the editor. It is a flat graph: `nodes` and `edges` are both required (a single-node flow passes `edges: []`); node **positions** are derived by `com.db.tws.xsight.flow.core` (ELK), and `viewport` is an optional camera override.
- **`FlowDocument`** — the `FLOW_DATA` payload: `{ data, config?, parent?, revision?, execution? }`. `revision` is the host-defined document identity that standalone `EXECUTION_STATE` snapshots must echo; `execution` is an optional execution snapshot delivered atomically with the document (no first-paint race).
- **`ExecutionState`** — one full execution overlay snapshot: `{ revision, nodes: Record<nodeId, NodeExecution>, focus? }` with snapshot-replace semantics (an absent nodeId means "no execution state there"). Per node, `NodeExecution` carries either aggregate `counts: NodeStatusCount[]` + truncated `preview: ContextRow[]` rows, or a single focused `status`. See `packages/api/src/execution.types.ts`.
- **`FlowEvent`** — typed events the iframe sends back to the host (FLOW_LOADED, FLOW_UPDATED, NODE_SELECTED, CONTEXT_SELECTED, etc.). Written as a distributive discriminated union — narrowing `event.type` narrows `event.payload`.
- **`FlowEventType`** — discriminated union of all event types.
- **`HistoryEntry`** — shared type for undo/redo entries.
- **`IFlowClient`** / **`IFlowEditorProps`** — contract interfaces for client implementations.
- **Leaf package — depends on no other internal package.** It is the canonical home of the shared contract types (`FlowNode`, `Viewport`, `FlowConfig`, etc.); `core` and every other package import these types _from_ `api`, not the other way around.

### `packages/core` — Domain Logic (framework-agnostic)

Framework-agnostic shared logic. Has **zero** React or UI dependencies. Depends on `api` for the shared contract types (`FlowNode`, `FlowConfig`, etc.).

- Pure transformation functions over the domain types defined in `api`.
- **Node positioning** — `FlowData` is a flat graph: a `FlowNode[]` plus **explicit** `edges` (there is no node tree). Pure functions seed and fit the layout:
  - `flattenHierarchy(nodes)` — assigns each node a throwaway row position; ELK computes the real ones from the explicit edges.
  - `computeAutoFitViewport(nodes)` — calculates a viewport that fits all nodes.
  - `deriveFlowState(nodes)` — orchestrates the above, returning `{ nodes, edges: [], viewport }`. Edges are taken from the `FlowData` payload, never derived.
- Positions and the auto-fit viewport are **derived**; `edges` are always explicit. Hosts may override the viewport via `FlowData`.
- **Node display model.** Display comes **only** from top-level fields (`title` / `subTitle` / `description` / `status`); the node's appendix comes from its rjsf `form` (`NodeForm`, via `appendixEntriesFromForm` in `components`). The editor projects a node onto React Flow's `data` bag via `toNodeRenderData` (in `components`, applied at the canvas boundary), reading top-level fields + `form` only. (This replaced the former `enrichNodeData` mirror.) Wire nodes carry no free-form `data` field today — one may be re-added later if a host needs it; `FixedLayoutNode` keeps an internal `data` purely because React Flow requires it.
- **`applyElkLayout(nodes, edges, direction, options?)`** — async graph layout via `elkjs` (layered algorithm, `"horizontal"` or `"vertical"`). `options.nodeSpacing` controls inter-node spacing (between-layer spacing is `nodeSpacing * 2`); clamped to `MIN_NODE_SPACING` (80 px). `elkjs` is lazy-imported so consumers that never call this function pay no bundle cost. Used by the editor to lay out DAGs cleanly when the host's positions would otherwise overlap.
- **`deriveProgressWave(nodes, edges, options?)`** — pure derivation of _when the progress wave is on each ring and edge_, from graph structure + the ring each node shows (`{ id, ring? }` — the caller resolves it, so there is one answer to "which node has a ring"). Walks backward from every running anchor, preferring ring-bearing predecessors so the wave stays on the chain of visible status rings, and emits `nodeWave` / `edgeWave` maps of `WaveTiming` (`{ start, duration, cycle }`, seconds) consumed by `ProgressWaveContext` in `components`. The model is one wavefront per cycle: it leaves every source at `t = 0` and moves at **one constant speed**, so a stretch's start is its distance from the source ÷ speed. Every node is routed once, so two anchors that share an upstream stretch share its timing exactly and the wave visibly forks where their paths part. Distances come from `options.lengths` — two lookups, `node(id)` and `edge(id)`, asked only about what the wave travels (and not at all when nothing is running); they only shape how even the speed looks — the timing is continuous by construction. A trip longer than `maxTravel` raises the wavefront's speed instead of the duration. A running anchor's entry is its loop: one lap is a whole fraction of the cycle, phased so the circling swell passes the ring's entry as the wavefront lands — and paced from the _base_ speed, so a deep flow that hurries the wavefront does not spin its running rings. **Never modifies node status** — the wave is purely visual; "regular" nodes stay regular. Static fallback (`saturated: true`) when the anchor count exceeds `maxAnimatedPaths` (default 12), so large flows degrade to coloured-but-still rings and edges. Lives next to `applyElkLayout` because both are pure, framework-agnostic graph transformations.
- Shared error types.

### `packages/client` — Host-Side Library

The library that 3rd-party host applications import to embed the flow editor. Depends on `api` and `core`.

- **`FlowProvider`** — React Context Provider that manages postMessage communication with the iframe. Handles origin validation, event dispatching, and readiness tracking.
- **`FlowEditor`** — React component that renders an `<iframe>` pointing to the editor app. Smart default URL: `/xsight-flow/` or `http://localhost:5773/xsight-flow/` when `flow=local` is in the URL.
- **`useFlow()`** — hook returning `{ sendFlowData, sendFlowDocument, sendExecutionState, lastEvent, isReady }`. `sendFlowData(data, config?, parent?)` is the positional convenience; `sendFlowDocument(document)` sends the full `FlowDocument` (including `revision` and the `execution` passenger); `sendExecutionState(state)` pushes a standalone `EXECUTION_STATE` overlay tick.
- **`FlowContext`** — exported for advanced use cases.

**Usage in a host app:**

```tsx
import { FlowProvider, FlowEditor, useFlow } from "com.db.tws.xsight.flow.client";

function App() {
  return (
    <FlowProvider>
      <Controls />
      <FlowEditor style={{ flex: 1 }} />
    </FlowProvider>
  );
}

function Controls() {
  const { sendFlowData, lastEvent, isReady } = useFlow();
  // Send data to editor, react to events...
}
```

### `packages/client-core` — Framework-Agnostic Host Library

The host library for hosts that are not React — a legacy Angular 11 app, current Angular, or a plain page. Its only internal dependency is `api`, for types, and those are inlined into its `.d.ts` at build time, so it has no runtime dependencies at all.

- **`createFlowEditor({ container, src, allowedOrigins })`** — creates the editor's `<iframe>` in `container` and returns a handle: `ready` (resolves on `FLOW_LOADED`), `loadFlow`, `setExecutionState`, `on(type, handler)` typed per event, `onAny`, `destroy`. Flows and execution state sent before the editor is ready are held (the latest of each) and delivered in that order once it is. Messages go only to the origin of `src`; events are accepted only from that iframe and an allowed origin.
- **Built for the oldest host**: ES2018 output (ES modules + CommonJS) so webpack 4 parses it, and a self-contained `.d.ts` that TypeScript 4.1 reads — `scripts/legacy-dts.mjs` rewrites the one newer export form and fails the build on any other.
- **Angular**: no compiled Angular library (one could not serve both Angular 11's View Engine and Angular 16+). Instead `examples/angular-11` and `examples/angular-latest` hold a component each that apps copy in and compile themselves.

### `packages/editor` — Editor Internals (iframe-side)

The full editor runtime that runs inside the iframe. Depends on `api`, `core`, `components`, `flow-schema`, `valtio-logger`, and valtio.

- **Valtio stores** — domain-specific proxy state:
  - `flow.store.ts` — node hierarchy, derived React Flow state (nodes, edges, viewport).
  - `editor.store.ts` — mode, toolbar config, panel state.
  - `history.store.ts` — undo/redo stack.
  - `execution.store.ts` — the live execution overlay (per-node `NodeExecution` slices, the focused context, and the revision/focus gates). Deliberately separate from `flowState`: execution ticks repaint without busting the canvas render cache or re-entering layout, and never reach the save/echo path.
  - `stores/actions/` — composite actions that coordinate across stores (`sync-from-iframe.action.ts` for `FLOW_DATA`, `sync-execution-state.action.ts` for rAF-coalesced `EXECUTION_STATE` ticks).
- **Services:**
  - `MessageReceiverService` — iframe-side message handler. Listens for `FlowMessage` from host, validates with Zod, sends `FlowEvent` back.
  - `ValidationService` — Zod schemas for runtime message validation.
  - `AuditService` — enterprise audit logging.
- **`EditorProvider`** — React provider that creates `MessageReceiverService`, wires incoming messages to stores, sends `FLOW_LOADED` on mount.
- **UI Components:** `EditorToolbar`, `FlowCanvas`, `PropertiesPopover` — the Properties form anchored next to the selected node/edge through `CanvasAnchor` (mounted inside `FlowCanvas`; 50rem wide by default, capped to the canvas and slid onto it when it would hang past an edge — over its node when the canvas is too short to hold it beside it, so the header and Save row stay on screen; editable in edit mode, read-only otherwise; movable and resizable; Save emits `NODE_UPDATED` / `EDGE_UPDATED` with the exact `changes`). The edge form edits `data.condition` in a condition builder (`useConditionBuilder` + `condition-draft.utils.ts`; sentence and CEL previews from core's `conditionToText` / `conditionToCel`), reported as a `data`/`condition` change.
- **Hooks:** `useInternalFlow`, `useEditor`, `useHistory`, `useEditorToolbar`, `usePropertiesPopover`, `useLayoutControls` (drives `applyElkLayout`; horizontal by default, applied once on first data load), `usePreventNodeCollision` (uses React Flow's built-in `getIntersectingNodes` AABB to revert a drop that lands on another node), `useDiscardChanges` (powers the "Discard changes" toolbar button; restores the pristine snapshot captured at data-load time).
- **Discard policy**: "Discard changes" reverts the full canvas to its initial state. The composite action `discardAllChanges` calls both `restorePristine` (nodes, edges, viewport, selection from the graph-data snapshot) and `resetLayout` (direction + node spacing from the layout-state snapshot). Both snapshots are captured by `useLayoutControls` after the initial auto-layout completes, so the user-visible "initial" reflects the post-ELK positions the user first saw — not the raw host payload.
- **`layout.store.ts`** owns `direction` and `nodeSpacing` plus their `initial*` snapshots; `useLayoutControls` reads from this store rather than holding the values in component state, so Discard restoring the initial values propagates to the canvas without any cross-hook coordination.
- **Handle re-measurement on direction change**: when `useLayoutControls` detects a direction toggle it calls React Flow's `useUpdateNodeInternals` after ELK settles, so each node's handle position (Left/Right → Top/Bottom) is re-measured and edges re-route to the correct sides. `fitView` runs after two `requestAnimationFrame` ticks so the camera centers on the freshly measured geometry.

### `packages/components` — UI Component Library

Shared UI component library. Depends on `core` and `@xyflow/react`. Uses **shadcn/ui** and **Tailwind CSS**.

- All shadcn/ui base components (Button, Input, Label, Separator, Slider, Dialog, Command, Tooltip, DropdownMenu).
- **React Flow controls** vendored from `ui.reactflow.dev`: `ZoomSlider` (zoom in/out/fit + slider), `NodeSearch` / `NodeSearchDialog` (Cmd/Ctrl+K palette), with the `useNodeSearchDialog` hook owning the keyboard shortcut. Provenance comments at the top of each vendored file name the registry URL and list local modifications.
- **`ViewOptionsMenu`** — the canvas's "View" button (top-right, next to Search nodes) and the non-modal popover it opens, holding every setting that changes how the flow is drawn, labelled and grouped: **Layout** (direction `Horizontal` / `Vertical`, node spacing, edge routing `Orthogonal` / `Polyline` / `Splines` — these re-run ELK, `applyElkLayout` lives in `core`), **Appearance** (theme `Light` / `Dark`, status rings `Outer` / `Inset`) and **Animation** (the "Wave animation" switch, wave size). Choices are `SegmentedChoice` groups of `aria-pressed` buttons; the spacing slider is bounded by `MIN_NODE_SPACING` (80) and `MAX_NODE_SPACING` (240) in steps of `NODE_SPACING_STEP` (20). Escape closes it (and is consumed, so an open Properties form stays open); a press outside closes it; it scrolls when the canvas is short. Open/close logic is `useViewOptionsMenu`.
- **`CanvasNavigation`** — the canvas's navigation bar, one compact group bottom-left: `[−] [103% ▾] [+] │ [⛶ Fit] │ [▦]`. The zoom-level button opens a menu (zoom in / out, to 100%, to fit, to selection, show / hide minimap) listing each shortcut — `+` `−` `⇧0` `⇧1` `⇧2` `M`, unmodified so Ctrl/⌘ ± stay the browser's page zoom, and ignored while a field, a menu or the Properties form (`.nokey`) has the key. The minimap is off by default (`uiPrefsState.showMinimap`, kept across flow loads) and opens right above the bar. Logic: `useCanvasNavigation` + `navigation-shortcuts.ts`. Settings top-right, navigation bottom-left: the right edge stays free for the View menu that drops down it.
- **`CanvasAnchor`** — attaches content to a node or an edge at screen scale (like `NodeToolbar` / `EdgeToolbar`) but in the canvas's top layer: portalled into the React Flow root, above the panels React Flow stacks over its renderer. The Properties form uses it, so the zoom controls and minimap never cover a field or its Save row; an open View menu raises its own panel above it.
- **`HandleOrientationContext` / `useHandleOrientation`** — context-driven `target` / `source` `Position` pair so React Flow handles re-anchor to top/bottom in vertical layouts and left/right in horizontal layouts. The editor wraps the canvas in `<HandleOrientationContext.Provider value={direction}>` so the direction flows alongside the View menu's direction choice without each node having to subscribe to a store.
- **`NodeAppendix` (vendored from `ui.reactflow.dev/node-appendix`) + `AppendixContext`** — wrapper that appends content (title fallback or explicit slot) to a node in an absolutely-positioned container. `resolveAppendixPosition` picks the side perpendicular to the current layout direction (horizontal → `"bottom"`, vertical → `"right"`) so the appendix never crosses edge routes. `AppendixContext.enabled` is driven by `ui-prefs.showAppendix` and toggled from the editor toolbar via the "Appendix" button.
- **Custom React Flow node types**: `InitiationNode` (green, start), `RegularNode` (default), `EndingNode` (red, end) — all wrapped by a shared `BaseNode`.
- **Execution-context overlay UI**: `NodeContextChip` (segmented aggregate counts, failures first, in the status-tag slot), `NodeContextPreview` (click-pinned row preview in a `NodeToolbar` portal — zero layout impact; only columns declared in the node's `ContextDisplay` ever render), `ContextFocusPill` ("Viewing {context}" exit pill), and the `useExecutionOverlay` hook (preview open state, Escape/click-away with focus restoration, execution-derived inset ring). Pure derivation helpers live in `node-context.utils.ts`.
- **AnimatedEdge** — custom React Flow edge with animated dashed stroke.
- **Progress wave** (`components/wave/`) — the ring or edge line itself swelling and glowing as a wavefront passes (it began life as a "comet" of particles, which is where the `cometAnimation` setting gets its name). `WaveStreak` draws it on one line as three smooth outlines (`halo`, `body`, `core`) that `useWaveStreak` rewrites on every frame; `StatusRing` and `EdgeWave` (rendered by **every** edge type) place it. What keeps it coherent:
  - **One clock.** All streaks subscribe to a single `requestAnimationFrame` loop (`wave-clock.ts`) and compute their position from its timestamp, so rings and edges that mounted at different moments are still in step — the swell leaves one line exactly as it enters the next.
  - **One source of ring truth.** `resolveNodeRing` (`node-ring.utils.ts`) is the pure form of "which ring does this node render"; the editor feeds its result into `deriveProgressWave`, so the wave anchors on exactly the rings on screen — authored status nodes and nodes the live execution overlay marks as running. `ring-geometry.utils.ts` owns the ring's shape, the wave's route along it and that route's length; the ring is placed from the node body's _measured_ border (`useNodeBox`), so it sits evenly on nodes whose border is not the plain 1 px.
  - **One timing shape.** A ring or an edge is told when the wave is on it as a `WaveTiming` — `{ start, duration, cycle }` in seconds. A running ring's lap is simply a crossing that starts again the moment it ends (`cycle === duration`). Each `StatusRing` reads its own timing from `ProgressWaveContext` by node id, so a change to the wave re-renders rings rather than the nodes around them.
  - **One switch for "is the canvas animating".** `useCanvasAnimated` is true while the `cometAnimation` toggle is on and the animation is not paused — `FlowRenderPrefs.animationPaused`, which the canvas sets from `ProgressWave.saturated` (more than 12 running nodes). Everything that runs _all the time_ follows it: the wave, the running rings' loops and the marching dashes of every edge type. It travels in the render prefs rather than being read from the wave, so an edge can know it without re-rendering on every tick of a live run. One-shot status effects — a ring fading in, the flash of a failure, the count flash on the context chip — follow the user's toggle alone: they cost next to nothing and a failure most needs to be seen on a busy run. Reduced motion is handled where each animation lives: CSS animations carry `motion-reduce:` variants, and the JS-driven wave asks `useWaveEnabled`, which is `useCanvasAnimated` minus `prefers-reduced-motion`. Either way nothing of the wave is rendered when it is off. A canvas that is switched on but held still — paused, or reduced motion — shows it: the View menu's "Wave animation" switch stays checked but dims, the reason is written under it (and is its accessible description), and the wave-size slider is disabled.
  - The wave's size follows `FlowRenderPrefs.waveSize` (held to the supported range where it is drawn); on a running ring the swell is capped at half the lap so it can never wrap round and meet its own tail. Its colours are the line's own colour plus the `--wave-*` theme tokens (see `doc/tailwind.md`).
  - Each streak mirrors its timing onto `data-wave-start` / `-duration` / `-cycle` (seconds), reports how many px of its line the wave is drawn on as `data-wave-length`, and exposes its route as `[data-wave-track]`, so manual QA and E2E read where and when the wave is without decoding animation internals.
  - **Why outlines per frame, not a CSS/WAAPI animation.** An SVG stroke has one width: it cannot taper, so a "line that swells" cannot be a stroke. Animated dashes stacked in several widths were tried first and show as visible steps with a banded glow; particles on `offset-path` (the previous comet) read as separate circles. A filled outline around the line's own path tapers smoothly and bends with the line. The cost is main-thread work per frame, which is why it is kept small: the swell's spine is computed once per frame and shared by the three layers, a streak the swell is not on does nothing, and the loop stops when no streak is mounted. As an observation rather than a budget: on the development laptop (Edge, fitted zoom) a flow at the animation limit — 12 running nodes, 24 streaks — rendered at the display's 60 fps with no long tasks. An automated FPS / long-task guard is still to be written (`performance.md`, "Measurement & regression guards", item 5).
- `nodeTypes` and `edgeTypes` maps for React Flow registration.
- `ThemeProvider` and `useTheme()` for theme management.
- `cn()` utility (clsx + tailwind-merge).
- CVA style variants (layout, typography, surfaces, interactive).
- `globals.css` with CSS custom properties and Tailwind v4 `@theme`, plus `tw-animate-css` for `data-[state=*]:animate-in` utilities used by Dialog/Command.
- `components.json` so `npx shadcn@latest add <url>` works out of the box; vendored files always use relative imports because tsup does not rewrite `@/` aliases.
- **Storybook** (`pnpm storybook`) for interactive component development.

### `packages/flow-data-examples` — FlowData Examples

Hardcoded `FlowData` examples for testing and playground use. Depends on `api` and `core`.

- `orgChart` — 5 "regular" nodes in an org chart shape with explicit edges.
- `workflowWithEdges` — 3 nodes (initiation → regular → ending) with explicit edges.
- `minimalSingleNode` — 1 "regular" node (simplest possible flow).
- `multiContextFanOut` — a payment batch fanning out into 5 execution contexts, with a scripted `executionFrames` timeline of `ExecutionState` snapshots (plus a `revision`) for the playground's execution replayer; the final frame is deliberately malformed to exercise `sanitizeExecutionState`.
- …plus appendix/ring/wave/subflow stress examples; `allExamples` — array of all examples with `name`, `description`, and `data: FlowData`. `FlowDataExample` enforces at the type level that `revision` and `executionFrames` are present together or not at all.

### `packages/flow-schema` — Runtime Validation Schemas

Zod schemas that validate `FlowData` / `FlowDocument` shapes at runtime — the single source of truth shared by the postMessage transport (`editor`) and the HTTP loader (`flow-fetch`). Depends on `core` and `api`.

- `flowDocumentSchema` / related schemas — runtime guards mirroring the `api` type contract.
- Consumed by `editor`'s `ValidationService` and by `flow-fetch`.

### `packages/flow-fetch` — HTTP FlowData Loader

A small host-side helper that fetches `FlowData` from a URL and validates it with `flow-schema` before handing it to the editor. Depends on `api` and `flow-schema`.

- Used by the `playground` to demonstrate server-side flow loading (`server-fetch` feature).

### `packages/valtio-logger` — Store Logging Utilities

Dev-only logging utilities for valtio stores (per-store toggles, microtask-batched change logging, a `window` console API). Has no internal package dependencies (depends on `valtio`; `valtio-plugin` is an optional peer). Depends on no other internal package.

- Wired into the `editor` stores for debugging; not part of the runtime data path.

### `apps/main` — Iframe Editor App

The editor application that runs inside the iframe. Composes `com.db.tws.xsight.flow.editor` and `com.db.tws.xsight.flow.components`.

- Provider nesting: `EditorProvider > ThemeProvider > EditorToolbar + FlowCanvas` (the Properties form lives inside `FlowCanvas`).
- Depends on `editor`, `components`, `core`, `api`.

### `packages/playground` — Host App Simulator

Simulates a 3rd-party host application embedding the flow editor.

- Uses `FlowProvider`, `FlowEditor`, and `useFlow()` from `com.db.tws.xsight.flow.client`.
- Dropdown selector with examples from `com.db.tws.xsight.flow.data-examples`.
- "Send" button calls `sendFlowData(example.data)` to send `FlowData` to the editor iframe.
- Displays editor readiness, last sent data, and last received event.
- Not shipped to production.

---

## Dependency Graph

![Flow package dependency graph](./diagrams/flow-dependency-graph.drawio.svg)

> **Editable source:** [`flow-dependency-graph.drawio`](./diagrams/flow-dependency-graph.drawio) — open in [diagrams.net](https://app.diagrams.net) / the VS Code draw.io extension, or paste into a Confluence **draw.io** macro via **Extras → Edit Diagram…**. The `.drawio.svg` above renders inline _and_ is itself editable in draw.io. Arrow `A → B` reads "A depends on B".

Key rules:

- `api` is the leaf dependency — it has zero runtime code and depends on no other internal package. It is the canonical home of the shared contract types.
- `core` depends only on `api` (for the contract types) and has zero React/UI dependencies.
- `client` is the host-side library — depends on `api` and `core` only.
- `client-core` is the framework-agnostic host library — depends on `api` only, for types inlined at build time.
- `editor` is the iframe-side runtime — depends on `api`, `core`, `components`, `flow-schema`, and `valtio-logger`.
- `components` depends on `api` and `core`.
- `flow-schema` depends on `core` and `api`; `flow-fetch` depends on `api` and `flow-schema`; `valtio-logger` has no internal dependencies.
- **Circular dependencies are prohibited.**
- `client`, `client-core` and `editor` never depend on each other — this is the microfrontend boundary.

---

## Message Protocol

### Host → Iframe (two commands)

```typescript
type FlowMessage = FlowDataMessage | ExecutionStateMessage;

/** Full document push — replaces the loaded flow and re-runs layout. */
interface FlowDataMessage {
  type: "FLOW_DATA";
  payload: FlowDocument; // { data, config?, parent?, revision?, execution? }
}

/**
 * Live execution overlay push — repaints per-node execution state on the
 * already-laid-out graph. Never triggers layout. Snapshot-replace semantics:
 * every message is the complete current state; an absent nodeId clears that
 * node. Standalone snapshots must echo the loaded document's `revision` or
 * they are dropped (stale/foreign-overlay protection); the `execution`
 * passenger inside a FLOW_DATA document skips that gate (atomic binding).
 */
interface ExecutionStateMessage {
  type: "EXECUTION_STATE";
  payload: ExecutionState; // { revision, nodes: Record<nodeId, NodeExecution>, focus? }
}
```

### Iframe → Host (events)

```typescript
// Distributive discriminated union — `event.type === "X"` narrows `event.payload`.
type FlowEvent<T extends FlowEventType = FlowEventType> = {
  [K in FlowEventType]: { type: K; payload: FlowEventPayloadMap[K] };
}[T];
```

The full `FlowEventType` list lives in `packages/api/src/events.ts`. Highlights:

```typescript
type FlowEventType =
  | "FLOW_LOADED" // { version } — once, on iframe mount
  | "FLOW_DATA_LOADED" // {} — after every applied FLOW_DATA
  | "FLOW_UPDATED" // { nodes: FlowNode[] }
  | "NODE_SELECTED" // { nodeId, node }
  | "NODE_DELETED"
  | "NODE_ADDED"
  | "NODE_MOVED"
  | "NODE_UPDATED"
  | "EDGE_UPDATED"
  | "NODE_SETTINGS_CLICK"
  | "NODE_LINK_STAGE_CLICK"
  | "NODE_DISPLAY_CLICK"
  | "NODE_SUBMIT_CLICK"
  | "NODE_MONITOR_CLICK"
  | "NODE_ACTION_CLICK"
  | "NODE_OPEN_CLICK"
  | "NODE_CLOSE"
  | "FLOW_BACK"
  // Execution-context round-trip:
  | "NODE_CONTEXTS_OPEN_CLICK" // { nodeId } — "Open full list" in the context preview
  | "CONTEXT_SELECTED" // { nodeId, contextId } — host answers with a focused EXECUTION_STATE
  | "CONTEXT_BACK" // { contextId } — host answers with the aggregate EXECUTION_STATE
  | "VIEWPORT_CHANGED"
  | "MODE_CHANGED"
  | "UNDO"
  | "REDO"
  | "FLOW_ERROR"
  | "FLOW_DATA_SAVED"
  | "EDIT_MODE_ENTERED"
  | "EDIT_MODE_EXITED";
```

### Execution overlay round-trip

1. Host sends `FLOW_DATA` with a `revision` (optionally with a first `execution` snapshot riding along).
2. Host streams `EXECUTION_STATE` ticks; the editor validates them (zod), sanitizes them against the loaded graph (`sanitizeExecutionState` in `core`), gates them on the `revision` echo, and applies them rAF-coalesced into `execution.store.ts` — pure paint, no relayout, no `FLOW_DATA_LOADED` ack.
3. User picks a context in a node's preview → editor emits `CONTEXT_SELECTED { nodeId, contextId }`.
4. Host answers with a focused `EXECUTION_STATE` (`focus: { contextId, label, traversedEdgeIds }`); the editor dims nodes absent from the snapshot and edges not in `traversedEdgeIds`, and shows the "Viewing …" focus pill. Focused snapshots answering a superseded selection are dropped.
5. "Back to all contexts" → `CONTEXT_BACK { contextId }` → host answers with the aggregate snapshot.

---

## Data Flow

### Host App → Iframe Editor

![Sequence: host app sends FlowData through to the editor stores and canvas](./diagrams/architecture-sequence-data-load.drawio.svg)

> **Editable source:** [`architecture-sequence-data-load.drawio`](./diagrams/architecture-sequence-data-load.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

### Iframe Editor → Host App

![Sequence: user interaction fans out to internal re-render and external host event](./diagrams/architecture-event-flow.drawio.svg)

> **Editable source:** [`architecture-event-flow.drawio`](./diagrams/architecture-event-flow.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

---

## Flow-Config Defaults

When a host sends a `FlowDocument` whose `config` object omits a field, the editor falls back to a **deterministic baseline** instead of inheriting whatever the user had set in a previous session. This makes flow loads predictable and lets hosts ship a flow without thinking about every editor preference.

**Precedence (highest to lowest):**

1. **Per-load `FlowConfig.<field>`** — the value on the message wins if present.
2. **Active runtime defaults** — set by `EditorProvider`'s `defaults` prop on mount; falls back to `DEFAULT_FLOW_CONFIG` for any field the host doesn't override.
3. **Built-in `DEFAULT_FLOW_CONFIG`** (in `packages/editor/src/stores/flow-config.defaults.ts`):

   | Field            | Built-in default |
   | ---------------- | ---------------- |
   | `direction`      | `"horizontal"`   |
   | `edgeRouting`    | `"SPLINES"`      |
   | `ringType`       | `"inset"`        |
   | `darkMode`       | `false`          |
   | `cometAnimation` | `true`           |
   | `waveSize`       | `1`              |

   `waveSize` scales the progress wave (`1` is the designed size); it is clamped to `0.5`–`1.5` (`WAVE_SIZE` in `core`) and is also adjustable from the canvas toolbar slider, in steps of `0.1`. The default is the middle of that range on purpose, so the slider rests at its centre and reads 100%.

**Host override at editor init** — useful when an integrator wants a neutral baseline (e.g. orthogonal + outer) without forcing those values into every `FlowConfig`:

```tsx
// apps/main/src/App.tsx (or wherever the editor mounts)
<EditorProvider defaults={{ edgeRouting: "ORTHOGONAL", ringType: "outer" }}>
  <FlowCanvas />
</EditorProvider>
```

The override is merged into the built-ins on mount via `setFlowConfigDefaults` and reset on unmount.

The single sync action `syncFromIframe` reads `getActiveFlowConfigDefaults()` per load so this resolution stays in one place — see `packages/editor/src/stores/actions/sync-from-iframe.action.ts`.

---

## Theming Architecture

Theming uses **CSS custom properties** consumed by Tailwind CSS v4, following the shadcn/ui convention.

![Theme cascade: globals.css to Tailwind theme to components, with ThemeProvider toggling dark mode](./diagrams/architecture-theme-cascade.drawio.svg)

> **Editable source:** [`architecture-theme-cascade.drawio`](./diagrams/architecture-theme-cascade.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

`ThemeProvider` manages theme switching via CSS classes on `<html>`.

---

## Build and Tooling

| Concern           | Tool                                                 |
| ----------------- | ---------------------------------------------------- |
| Package manager   | pnpm (workspace protocol)                            |
| Build             | Vite (apps), tsup (packages)                         |
| Language          | TypeScript (strict mode)                             |
| UI framework      | React                                                |
| State management  | Valtio (editor internals)                            |
| Component library | shadcn/ui + cmdk (command palette) + Radix Dialog    |
| Styling           | Tailwind CSS v4 + tw-animate-css                     |
| Validation        | Zod (editor internals)                               |
| Linting           | ESLint                                               |
| Formatting        | Prettier                                             |
| Flow rendering    | React Flow (@xyflow/react)                           |
| Graph layout      | elkjs (lazy-imported in `core` for `applyElkLayout`) |
| Component docs    | Storybook                                            |
| E2E testing       | Playwright + playwright-bdd                          |
| Testing           | Vitest + React Testing Library                       |
