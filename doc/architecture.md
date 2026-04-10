# Architecture

> See also: [Microfrontend Architecture](./microfrontend-architecture.md) — a Confluence-ready deep-dive into the microfrontend pattern, iframe communication, and deployment model with full diagrams.

## Overview

**Flow** is a pnpm monorepo for an enterprise banking flow editor built on the **microfrontend** pattern. The editor runs inside an **iframe** — a fully isolated browsing context. Host applications embed it using the `com.db.tws.xsight.flow.client` library and communicate exclusively via `postMessage`. The codebase uses React 19, TypeScript (strict), shadcn/ui, Tailwind CSS v4, and Valtio.

### High-Level System Diagram

```mermaid
graph TB
    subgraph "Host Application (Parent Window)"
        HostApp["3rd-Party Banking App"]
        ClientLib["com.db.tws.xsight.flow.client<br/><small>FlowProvider · FlowEditor · useFlow()</small>"]
        HostApp --> ClientLib
    end

    subgraph "Iframe Boundary (postMessage)"
        IFrame["&lt;iframe src='/xsight-flow/'&gt;"]
    end

    subgraph "Editor Microfrontend (Iframe)"
        MRS["MessageReceiverService<br/><small>Origin + Zod validation</small>"]
        EditorProv["EditorProvider"]
        Stores["Valtio Stores"]
        CoreTrans["com.db.tws.xsight.flow.core Transformations"]
        UI["FlowCanvas + Toolbar + Sidebar"]
        MRS --> EditorProv --> Stores --> CoreTrans --> UI
    end

    ClientLib -- "FlowMessage" --> IFrame --> MRS
    UI -- "FlowEvent" --> ClientLib
```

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
- **`FlowData`** — `{ nodes: HierarchyNode[], edges?: FlowEdge[], viewport?: Viewport }` — the core data structure hosts send to the editor. Edges and viewport are optional; when omitted, they are derived from the node hierarchy by `com.db.tws.xsight.flow.core`.
- **`FlowEvent`** — typed events the iframe sends back to the host (FLOW_LOADED, FLOW_UPDATED, NODE_SELECTED, etc.).
- **`FlowEventType`** — discriminated union of all event types.
- **`HistoryEntry`** — shared type for undo/redo entries.
- **`IFlowClient`** / **`IFlowEditorProps`** — contract interfaces for client implementations.
- Depends only on `core` for type re-exports (`HierarchyNode`, `Viewport`, `FlowConfig`).

### `packages/core` — Domain Logic (framework-agnostic)

Framework-agnostic shared logic. Has **zero** React or UI dependencies.

- Domain models and TypeScript types/interfaces (`HierarchyNode`, `FlowConfig`, etc.).
- **Node-to-Flow transformation** — pure functions that derive React Flow state from the node hierarchy:
  - `deriveEdges(hierarchy)` — generates `Edge[]` from parent→child relationships.
  - `flattenHierarchy(hierarchy)` — flattens the tree into `Node[]` with computed positions.
  - `computeAutoFitViewport(nodes)` — calculates viewport to fit all nodes.
  - `deriveFlowState(hierarchy)` — orchestrates all transformations, returning `{ nodes, edges, viewport }`.
- Edges, viewport, and positions are **derived automatically** from the hierarchy. Hosts may optionally provide explicit edges and viewport via `FlowData` to override the derived values.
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

The full editor runtime that runs inside the iframe. Depends on `api`, `core`, `components`, valtio, and zod.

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
- **Hooks:** `useInternalFlow`, `useEditor`, `useHistory`, `useEditorToolbar`, `useEditorSidebar`.

### `packages/components` — UI Component Library

Shared UI component library. Depends on `core` and `@xyflow/react`. Uses **shadcn/ui** and **Tailwind CSS**.

- All shadcn/ui base components (Button, Input, Label, Separator, Tooltip, DropdownMenu).
- **Custom React Flow node types**: `InitiationNode` (green, start), `RegularNode` (default), `EndingNode` (red, end) — all wrapped by a shared `BaseNode`.
- **AnimatedEdge** — custom React Flow edge with animated dashed stroke.
- `nodeTypes` and `edgeTypes` maps for React Flow registration.
- `ThemeProvider` and `useTheme()` for theme management.
- `cn()` utility (clsx + tailwind-merge).
- CVA style variants (layout, typography, surfaces, interactive).
- `globals.css` with CSS custom properties and Tailwind v4 `@theme`.
- **Storybook** (`pnpm storybook`) for interactive component development.

### `packages/flow-data-examples` — FlowData Examples

Hardcoded `FlowData` examples for testing and playground use. Depends on `api` and `core`.

- `orgChart` — 5 "regular" nodes in an org chart hierarchy (edges derived).
- `workflowWithEdges` — 3 nodes (initiation → regular → ending) with explicit edges.
- `fullRestore` — 3 nodes + explicit edges + viewport (demonstrates exact view restore).
- `minimalSingleNode` — 1 "regular" node (simplest possible flow).
- `allExamples` — array of all examples with `name`, `description`, and `data: FlowData`.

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

```mermaid
graph BT
    Core["com.db.tws.xsight.flow.core<br/><small>leaf — no deps</small>"]
    API["com.db.tws.xsight.flow.api<br/><small>types only</small>"]
    Client["com.db.tws.xsight.flow.client<br/><small>host-side library</small>"]
    Editor["com.db.tws.xsight.flow.editor<br/><small>iframe-side internals</small>"]
    Components["com.db.tws.xsight.flow.components<br/><small>UI library</small>"]
    Examples["com.db.tws.xsight.flow.data-examples<br/><small>example payloads</small>"]
    Playground["com.db.tws.xsight.flow.playground<br/><small>host simulator</small>"]
    Main["apps/main<br/><small>iframe editor app</small>"]

    Core --> API
    Core --> Components
    API --> Client
    API --> Editor
    API --> Examples
    Components --> Editor
    Client --> Playground
    Examples --> Playground
    Editor --> Main
    Components --> Main
```

Key rules:

- `core` is a leaf dependency — it depends on no other internal packages.
- `api` depends only on `core` and has zero runtime code.
- `client` is the host-side library — depends on `api` and `core` only.
- `editor` is the iframe-side runtime — absorbs stores, services, and internal hooks.
- `components` depends only on `core`.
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
  | "FLOW_UPDATED" // { nodes: HierarchyNode[] }
  | "NODE_SELECTED" // { nodeId: string, node: HierarchyNode }
  | "NODE_DELETED" // { nodeId: string }
  | "NODE_ADDED" // { node: HierarchyNode, parentId?: string }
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

```mermaid
sequenceDiagram
    participant Host as Host App
    participant FP as FlowProvider
    participant MRS as MessageReceiverService
    participant EP as EditorProvider
    participant Store as Valtio Stores
    participant Core as com.db.tws.xsight.flow.core
    participant UI as FlowCanvas + Editor

    Host->>FP: sendFlowData(data, config)
    FP->>MRS: postMessage(FlowMessage)
    MRS->>MRS: Validate origin + Zod schema
    MRS->>EP: onMessage(FlowMessage)
    EP->>Store: setFlowData(data)
    Store->>Core: deriveFlowState(hierarchy)
    Core-->>Store: { nodes, edges, viewport }
    Store-->>UI: Reactive render
```

### Iframe Editor → Host App

```mermaid
sequenceDiagram
    participant User
    participant UI as FlowCanvas
    participant Store as Valtio Store
    participant MRS as MessageReceiverService
    participant FP as FlowProvider
    participant Host as Host App

    User->>UI: Interact (select, delete, move)
    UI->>Store: Store action

    par Internal
        Store-->>UI: Re-derive & re-render
    and External
        Store->>MRS: sendEvent(FlowEvent)
        MRS->>FP: parent.postMessage(FlowEvent)
        FP-->>Host: useFlow().lastEvent updates
    end
```

---

## Theming Architecture

Theming uses **CSS custom properties** consumed by Tailwind CSS v4, following the shadcn/ui convention.

```mermaid
flowchart TD
    A["globals.css<br/><small>:root { --background, --primary, ... }<br/>.dark { --background, --primary, ... }</small>"]
    B["Tailwind @theme<br/><small>--color-background: hsl(var(--background))</small>"]
    C["Components<br/><small>className='bg-background text-primary'</small>"]
    D["ThemeProvider<br/><small>Toggles .dark class on &lt;html&gt;</small>"]

    A --> B --> C
    D --> A
```

`ThemeProvider` manages theme switching via CSS classes on `<html>`.

---

## Build and Tooling

| Concern           | Tool                           |
| ----------------- | ------------------------------ |
| Package manager   | pnpm (workspace protocol)      |
| Build             | Vite (apps), tsup (packages)   |
| Language          | TypeScript (strict mode)       |
| UI framework      | React                          |
| State management  | Valtio (editor internals)      |
| Component library | shadcn/ui                      |
| Styling           | Tailwind CSS v4                |
| Validation        | Zod (editor internals)         |
| Linting           | ESLint                         |
| Formatting        | Prettier                       |
| Flow rendering    | React Flow (@xyflow/react)     |
| Component docs    | Storybook                      |
| E2E testing       | Playwright + playwright-bdd    |
| Testing           | Vitest + React Testing Library |
