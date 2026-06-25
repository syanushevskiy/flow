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

- **`FlowMessage`** — the single message type host apps send to the iframe (`FlowData` + optional config).
- **`FlowData`** — `{ nodes: FlowNode[], edges: FlowEdge[], viewport?: Viewport, mode?: FlowMode }` — the core data structure hosts send to the editor. It is a flat graph: `nodes` and `edges` are both required (a single-node flow passes `edges: []`); node **positions** are derived by `com.db.tws.xsight.flow.core` (ELK), and `viewport` is an optional camera override.
- **`FlowEvent`** — typed events the iframe sends back to the host (FLOW_LOADED, FLOW_UPDATED, NODE_SELECTED, etc.).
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
- **`deriveProgressWave(nodes, edges, options?)`** — pure derivation of the animated comet's per-segment timing from graph structure + each node's `status`. Walks backward from every `status: "running"` anchor, preferring ring-bearing predecessors so the comet stays on the chain of visible status rings, and emits `nodeWave` / `edgeWave` maps consumed by `ProgressWaveContext` in `components`. **Never modifies node status** — the comet is purely visual; "regular" nodes stay regular. Static-fallback when the anchor count exceeds `maxAnimatedPaths` (default 12) so large flows degrade gracefully to coloured-but-still paths with zero animation cost. Lives next to `applyElkLayout` because both are pure, framework-agnostic graph transformations.
- Shared error types.

### `packages/client` — Host-Side Library

The library that 3rd-party host applications import to embed the flow editor. Depends on `api` and `core`.

- **`FlowProvider`** — React Context Provider that manages postMessage communication with the iframe. Handles origin validation, event dispatching, and readiness tracking.
- **`FlowEditor`** — React component that renders an `<iframe>` pointing to the editor app. Smart default URL: `/xsight-flow/` or `http://localhost:5773/xsight-flow/` when `flow=local` is in the URL.
- **`useFlow()`** — hook returning `{ sendFlowData, lastEvent, isReady }` for host apps to send data and receive events.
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

### `packages/editor` — Editor Internals (iframe-side)

The full editor runtime that runs inside the iframe. Depends on `api`, `core`, `components`, `flow-schema`, `valtio-logger`, and valtio.

- **Valtio stores** — domain-specific proxy state:
  - `flow.store.ts` — node hierarchy, derived React Flow state (nodes, edges, viewport).
  - `editor.store.ts` — mode, toolbar config, panel state.
  - `history.store.ts` — undo/redo stack.
  - `stores/actions/` — composite actions that coordinate across stores.
- **Services:**
  - `MessageReceiverService` — iframe-side message handler. Listens for `FlowMessage` from host, validates with Zod, sends `FlowEvent` back.
  - `ValidationService` — Zod schemas for runtime message validation.
  - `AuditService` — enterprise audit logging.
- **`EditorProvider`** — React provider that creates `MessageReceiverService`, wires incoming messages to stores, sends `FLOW_LOADED` on mount.
- **UI Components:** `EditorToolbar`, `EditorSidebar`, `FlowCanvas`.
- **Hooks:** `useInternalFlow`, `useEditor`, `useHistory`, `useEditorToolbar`, `useEditorSidebar`, `useLayoutControls` (drives `applyElkLayout`; horizontal by default, applied once on first data load), `usePreventNodeCollision` (uses React Flow's built-in `getIntersectingNodes` AABB to revert a drop that lands on another node), `useDiscardChanges` (powers the "Discard changes" toolbar button; restores the pristine snapshot captured at data-load time).
- **Discard policy**: "Discard changes" reverts the full canvas to its initial state. The composite action `discardAllChanges` calls both `restorePristine` (nodes, edges, viewport, selection from the graph-data snapshot) and `resetLayout` (direction + node spacing from the layout-state snapshot). Both snapshots are captured by `useLayoutControls` after the initial auto-layout completes, so the user-visible "initial" reflects the post-ELK positions the user first saw — not the raw host payload.
- **`layout.store.ts`** owns `direction` and `nodeSpacing` plus their `initial*` snapshots; `useLayoutControls` reads from this store rather than holding the values in component state, so Discard restoring the initial values propagates to the canvas without any cross-hook coordination.
- **Handle re-measurement on direction change**: when `useLayoutControls` detects a direction toggle it calls React Flow's `useUpdateNodeInternals` after ELK settles, so each node's handle position (Left/Right → Top/Bottom) is re-measured and edges re-route to the correct sides. `fitView` runs after two `requestAnimationFrame` ticks so the camera centers on the freshly measured geometry.

### `packages/components` — UI Component Library

Shared UI component library. Depends on `core` and `@xyflow/react`. Uses **shadcn/ui** and **Tailwind CSS**.

- All shadcn/ui base components (Button, Input, Label, Separator, Slider, Dialog, Command, Tooltip, DropdownMenu).
- **React Flow controls** vendored from `ui.reactflow.dev`: `ZoomSlider` (zoom in/out/fit + slider), `NodeSearch` / `NodeSearchDialog` (Cmd/Ctrl+K palette), with the `useNodeSearchDialog` hook owning the keyboard shortcut. Provenance comments at the top of each vendored file name the registry URL and list local modifications.
- **`LayoutControls`** — horizontal/vertical toggle panel + a node-spacing slider for the ELK layout (`applyElkLayout` lives in `core`). Active direction is reflected via `aria-pressed`; the slider is bounded by `MIN_NODE_SPACING` (80) and `MAX_NODE_SPACING` (240) in steps of `NODE_SPACING_STEP` (20).
- **`HandleOrientationContext` / `useHandleOrientation`** — context-driven `target` / `source` `Position` pair so React Flow handles re-anchor to top/bottom in vertical layouts and left/right in horizontal layouts. The editor wraps the canvas in `<HandleOrientationContext.Provider value={direction}>` so the direction flows alongside `LayoutControls` toggles without each node having to subscribe to a store.
- **`NodeAppendix` (vendored from `ui.reactflow.dev/node-appendix`) + `AppendixContext`** — wrapper that appends content (title fallback or explicit slot) to a node in an absolutely-positioned container. `resolveAppendixPosition` picks the side perpendicular to the current layout direction (horizontal → `"bottom"`, vertical → `"right"`) so the appendix never crosses edge routes. `AppendixContext.enabled` is driven by `ui-prefs.showAppendix` and toggled from the editor toolbar via the "Appendix" button.
- **Custom React Flow node types**: `InitiationNode` (green, start), `RegularNode` (default), `EndingNode` (red, end) — all wrapped by a shared `BaseNode`.
- **AnimatedEdge** — custom React Flow edge with animated dashed stroke.
- `nodeTypes` and `edgeTypes` maps for React Flow registration.
- `ThemeProvider` and `useTheme()` for theme management.
- `cn()` utility (clsx + tailwind-merge).
- CVA style variants (layout, typography, surfaces, interactive).
- `globals.css` with CSS custom properties and Tailwind v4 `@theme`, plus `tw-animate-css` for `data-[state=*]:animate-in` utilities used by Dialog/Command.
- `components.json` so `npx shadcn@latest add <url>` works out of the box; vendored files always use relative imports because tsup does not rewrite `@/` aliases.
- **Storybook** (`pnpm storybook`) for interactive component development.

### `packages/flow-data-examples` — FlowData Examples

Hardcoded `FlowData` examples for testing and playground use. Depends on `api` and `core`.

- `orgChart` — 5 "regular" nodes in an org chart hierarchy (edges derived).
- `workflowWithEdges` — 3 nodes (initiation → regular → ending) with explicit edges.
- `fullRestore` — 3 nodes + explicit edges + viewport (demonstrates exact view restore).
- `minimalSingleNode` — 1 "regular" node (simplest possible flow).
- `allExamples` — array of all examples with `name`, `description`, and `data: FlowData`.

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

- Provider nesting: `EditorProvider > ThemeProvider > EditorToolbar + FlowCanvas + EditorSidebar`.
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
- `editor` is the iframe-side runtime — depends on `api`, `core`, `components`, `flow-schema`, and `valtio-logger`.
- `components` depends on `api` and `core`.
- `flow-schema` depends on `core` and `api`; `flow-fetch` depends on `api` and `flow-schema`; `valtio-logger` has no internal dependencies.
- **Circular dependencies are prohibited.**
- `client` and `editor` never depend on each other — this is the microfrontend boundary.

---

## Message Protocol

### Host → Iframe (single command)

```typescript
interface FlowMessage {
  type: "FLOW_DATA";
  payload: {
    data: FlowData; // { nodes, edges?, viewport? }
    config?: FlowConfig;
  };
}
```

### Iframe → Host (events)

```typescript
interface FlowEvent<T extends FlowEventType> {
  type: T;
  payload: FlowEventPayloadMap[T];
}

type FlowEventType =
  | "FLOW_LOADED" // { version: string }
  | "FLOW_UPDATED" // { nodes: FlowNode[] }
  | "NODE_SELECTED" // { nodeId: string, node: FlowNode }
  | "NODE_DELETED" // { nodeId: string }
  | "NODE_ADDED" // { node: FlowNode, parentId?: string }
  | "NODE_MOVED" // { nodeId: string, position: { x, y } }
  | "VIEWPORT_CHANGED" // { viewport: Viewport }
  | "MODE_CHANGED" // { mode: "select" | "pan" | "connect" }
  | "UNDO" // { entry: HistoryEntry }
  | "REDO" // { entry: HistoryEntry }
  | "FLOW_ERROR"; // { code: string, message: string }
```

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

   | Field         | Built-in default |
   | ------------- | ---------------- |
   | `direction`   | `"horizontal"`   |
   | `edgeRouting` | `"SPLINES"`      |
   | `ringType`    | `"inset"`        |
   | `darkMode`    | `false`          |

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
