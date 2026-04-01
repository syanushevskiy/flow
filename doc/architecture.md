# Architecture

## Overview

**Flow** is a pnpm monorepo consisting of a main application and a set of shared packages. The codebase uses React, TypeScript, shadcn/ui, and Tailwind CSS.

---

## Project Structure

```
flow/
├── apps/
│   └── main/                  # Main application (React + Vite)
├── packages/
│   ├── api/                   # API layer — HTTP clients, request/response types, endpoints
│   ├── client/                # Client-side state management, providers, and runtime
│   ├── core/                  # Core domain models, types, utilities, and shared logic
│   ├── playground/            # Interactive playground for testing and experimenting
│   ├── components/            # Shared UI component library (shadcn/ui + Tailwind)
│   └── editor/                # Rich editor package (shadcn/ui + Tailwind)
├── doc/
│   ├── architecture.md        # This file
│   └── guidelines.md          # Development guidelines
├── pnpm-workspace.yaml
├── package.json               # Root package.json (workspace scripts, shared devDependencies)
├── tsconfig.base.json         # Shared TypeScript configuration
├── tailwind.config.ts         # Shared Tailwind configuration
└── .npmrc
```

---

## Package Descriptions

### `apps/main`

The primary user-facing application. Composes packages into a running product.

- Owns routing, layout, and page-level composition.
- Initializes the `ThemeProvider` and persists theme preferences.
- Depends on all packages as needed.

### `packages/core`

Framework-agnostic shared logic. Has **zero** React or UI dependencies.

- Domain models and TypeScript types/interfaces (`HierarchyNode`, `FlowConfig`, etc.).
- **Node-to-Flow transformation** — pure functions that derive React Flow state from the node hierarchy:
  - `deriveEdges(hierarchy)` — generates `Edge[]` from parent→child relationships in the tree.
  - `flattenHierarchy(hierarchy)` — flattens the tree into `Node[]` with computed positions (layout algorithm).
  - `computeAutoFitViewport(nodes)` — calculates viewport to fit all nodes.
  - `deriveFlowState(hierarchy)` — orchestrates all transformations, returning `{ nodes, edges, viewport }`.
- Edges, viewport, and node positions are **internal implementation** — they are never part of the cross-iframe payload. They exist only inside `packages/core` and the valtio stores.
- Pure utility functions (validation, formatting, transformations).
- Constants and configuration schemas.
- Shared error types.

### `packages/api`

API communication layer. Depends on `core` for shared types.

- Typed HTTP client wrappers (REST/GraphQL).
- Request/response type definitions.
- API endpoint constants and route builders.
- Serialization and deserialization helpers.
- **Cross-iframe API** — a strictly-typed messaging protocol for communication between the host application and embedded iframes via `postMessage`.
  - Uses a **single message type** (`FlowMessage`) with a **single payload shape** (`FlowMessagePayload`).
  - The payload contains only the **node hierarchy** (`HierarchyNode[]`) and optional editor config. Edges, viewport, and layout are **not part of the payload** — they are internal concerns derived by `packages/core`.
  - Provides `sendMessage()` and `onMessage()` primitives for bidirectional iframe communication.
  - Handles message serialization, origin validation via allowlist, and runtime schema validation (Zod).
  - See [cross-iframe-architecture.md](./cross-iframe-architecture.md) for full type definitions and diagrams.

### `packages/client`

Client-side runtime and state management. Depends on `core` and `api`.

Uses **valtio** for all application state. React Context is used only for dependency injection (services, providers), not for storing application state.

Each cross-iframe feature follows a **service → context → hook** pattern:

- **Valtio stores** — domain-specific proxy state split per concern:
  - `flow.store.ts` — node hierarchy (`HierarchyNode[]`), plus derived React Flow state (nodes, edges, viewport) computed via `packages/core` transformation functions.
  - `editor.store.ts` — mode, toolbar config, panel state.
  - `history.store.ts` — undo/redo stack.
  - `stores/actions/` — composite actions that coordinate across stores.
- Authentication and session management.
- Hooks that bridge valtio stores to React via `useSnapshot()` (e.g., `useFlowCanvas`, `useEditorToolbar`).
- **Cross-iframe messaging** — structured as three layers:
  - **`CrossIframeService`** — a framework-agnostic class that wraps `packages/api`'s cross-iframe API. Manages the `postMessage` listener lifecycle, validates origins, deserializes incoming `FlowMessage` payloads, and exposes `subscribe()` / `send()` methods. Can be instantiated and tested outside of React.
  - **`CrossIframeContext` + `CrossIframeProvider`** — a React context that creates and owns a `CrossIframeService` instance. On incoming messages, stores the node hierarchy in valtio (not React state). Cleans up the listener on unmount.
  - **`useCrossIframe()` hook** — consumes `CrossIframeContext` and returns `{ lastEvent, send }`. This is the only public API components and other hooks use to interact with iframe messaging.
- **`CoreProvider`** — a top-level React context provider that wires `CrossIframeService` to valtio stores.
  - On incoming `FlowMessage`, stores the node hierarchy in `flowState`. `packages/core` transformation functions (`deriveFlowState`) automatically compute edges, positions, and viewport from the hierarchy.
  - Uses `subscribe()` (valtio) to watch node hierarchy changes and push the updated hierarchy back to the host via `CrossIframeService.send()` (only hierarchy — never edges or viewport).
  - Downstream hooks (`useCoreFlow()`, `useCoreEditor()`) read derived state via `useSnapshot()` — no Context-based state.
  - The Editor and React Flow canvas are purely presentational — they render whatever the valtio stores supply, with no direct knowledge of the iframe transport.

### `packages/components`

Shared UI component library. Depends on `core`. Uses **shadcn/ui** and **Tailwind CSS**.

- All shadcn/ui base components (Button, Dialog, Input, etc.).
- Custom composite components built on top of shadcn/ui primitives.
- The `ThemeProvider` component and theme utilities.
- The `cn()` utility for class merging (clsx + tailwind-merge).
- **No business logic** — purely presentational.

### `packages/editor`

Rich editor package. Depends on `core` and `components`. Uses **shadcn/ui** and **Tailwind CSS**.

- Editor-specific UI components (toolbar, panels, canvas).
- Editor hooks encapsulating editing logic (`useEditorState`, `useSelection`, `useHistory`).
- Presentational editor components consume hooks but contain no business logic themselves.

### `packages/playground`

Interactive sandbox for experimentation and development.

- Renders components and editors in isolation.
- Useful for manual testing and demos.
- Not shipped to production.

---

## Dependency Graph

```
apps/main
├── packages/client
│   ├── packages/api
│   │   └── packages/core
│   └── packages/core
├── packages/components    (shadcn/ui + Tailwind)
│   └── packages/core
├── packages/editor        (shadcn/ui + Tailwind)
│   ├── packages/components
│   └── packages/core
└── packages/core

packages/playground
├── packages/components
├── packages/editor
└── packages/core
```

Key rules:
- `core` is a leaf dependency — it depends on no other internal packages.
- `api` depends only on `core`.
- `client` depends on `api` and `core`.
- `components` depends only on `core` (plus shadcn/ui and Tailwind as external deps).
- `editor` depends on `components` and `core`.
- `apps/main` can depend on any package.
- **Circular dependencies are prohibited.**

---

## Theming Architecture

Theming is implemented using **CSS custom properties** consumed by Tailwind CSS, following the shadcn/ui convention.

```
┌─────────────────────────────────────────────────┐
│  CSS Custom Properties (globals.css)            │
│  :root { --background, --primary, ... }         │
│  .dark { --background, --primary, ... }         │
│  .theme-* { custom overrides }                  │
└────────────────────┬────────────────────────────┘
                     │ referenced by
┌────────────────────▼────────────────────────────┐
│  tailwind.config.ts                             │
│  theme.extend.colors = {                        │
│    background: "hsl(var(--background))",         │
│    primary: "hsl(var(--primary))",               │
│    ...                                          │
│  }                                              │
└────────────────────┬────────────────────────────┘
                     │ used by
┌────────────────────▼────────────────────────────┐
│  Components                                     │
│  className="bg-background text-primary"         │
└─────────────────────────────────────────────────┘
```

### Theme Switching

`packages/components` exports a `ThemeProvider` that:

1. Reads the user's saved theme preference from `localStorage`.
2. Applies the corresponding CSS class (`dark`, `light`, or a custom theme class) to the document root.
3. Provides a `useTheme()` hook returning `{ theme, setTheme }` for any component to read or change the active theme.
4. Supports system preference detection via `prefers-color-scheme`.

### Adding a Custom Theme

1. Define a new set of CSS custom properties under a class (e.g., `.theme-ocean`).
2. Register the theme name in the `ThemeProvider` configuration.
3. Components automatically pick up the new values — no component changes required.

---

## Data Flow

### Standard API Flow

```
User Interaction
       │
       ▼
  Component (presentational — renders UI, calls hook-provided handlers)
       │
       ▼
  Custom Hook (business logic — state, effects, API orchestration)
       │
       ▼
  packages/client (state management, providers)
       │
       ▼
  packages/api (HTTP calls, typed requests)
 
```

### Cross-Iframe Flow

```
Host / Parent Window
       │
       │  postMessage(FlowMessage: node hierarchy + optional config)
       ▼
  packages/api — CrossIframe API (validate origin, validate FlowMessagePayload)
       │
       ▼
  packages/client — CrossIframeProvider (stores node hierarchy in valtio)
       │
       ▼
  packages/client — Valtio stores (flowState: node hierarchy + derived state)
       │
       ▼
  packages/core — deriveFlowState() (hierarchy → edges, positions, viewport)
       │
       ├──────────────────────┐
       ▼                      ▼
  React Flow Canvas      Editor (packages/editor)
  (derived nodes & edges)  (toolbar, panels, node editing)
```

The host sends only the **node hierarchy** — edges, viewport, and layout are derived internally by `packages/core`. Components never talk to APIs or manage complex state directly. The hook layer (powered by `useSnapshot()`) is the boundary between valtio stores and UI.

---

## Build and Tooling

| Concern            | Tool                          |
|--------------------|-------------------------------|
| Package manager    | pnpm (workspace protocol)     |
| Build              | Vite (apps), tsup (packages)  |
| Language           | TypeScript (strict mode)      |
| UI framework       | React                         |
| State management   | Valtio (proxy-based reactive) |
| Component library  | shadcn/ui                     |
| Styling            | Tailwind CSS                  |
| Linting            | ESLint                        |
| Formatting         | Prettier                      |
| Testing            | Vitest + React Testing Library|
