# Flow Editor — Microfrontend Architecture

## 1. Executive Summary

Flow is an **enterprise banking flow editor** built on the **microfrontend** pattern. The editor runs in an isolated `<iframe>` and communicates with host applications exclusively via `postMessage`. Host applications embed the editor using a thin client library (`com.db.tws.xsight.flow.client`) and never touch editor internals. This architecture provides **strong isolation**, **independent deployability**, and **zero coupling** between the host and the editor.

---

## 2. Microfrontend Principle

### What is a Microfrontend?

A microfrontend decomposes a web UI into independently developed, deployed, and runtime-isolated pieces. Each piece owns its own technology stack, state, and lifecycle. Communication happens through a well-defined contract — never through shared runtime state.

### How Flow Applies This

Flow uses **iframe-based isolation** — the strongest form of microfrontend boundary:

- **Host application** — A 3rd-party banking app that embeds the editor. It imports `com.db.tws.xsight.flow.client` (a lightweight React library) and renders an `<iframe>`.
- **Editor microfrontend** — A standalone React app (`apps/main`) served at `/xsight-flow/`. It runs in a separate browsing context with its own DOM, CSS, JavaScript, and state.
- **Contract** — Defined in `com.db.tws.xsight.flow.api` as pure TypeScript types. Zero runtime code. The host sends `FlowMessage`, the editor sends `FlowEvent`.

![Microfrontend system overview: host application, iframe boundary, and editor microfrontend](./diagrams/mfe-system-overview.drawio.svg)

> **Editable source:** [`mfe-system-overview.drawio`](./diagrams/mfe-system-overview.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

### Why Iframe Isolation?

| Benefit                    | Description                                                            |
| -------------------------- | ---------------------------------------------------------------------- |
| **CSS isolation**          | Editor styles never leak into the host and vice versa                  |
| **JS isolation**           | Separate JavaScript contexts — no global variable conflicts            |
| **Security**               | Origin validation on both sides; Zod schema validation at the boundary |
| **Independent deployment** | Editor can be deployed, versioned, and rolled back independently       |
| **Technology freedom**     | Editor uses React 19 + Valtio + Tailwind; host can use any framework   |
| **Failure isolation**      | Editor crash does not take down the host application                   |

---

## 3. System Architecture

### 3.1 Package Map

The monorepo is organized into **packages** (libraries) and **apps** (deployable units):

![Flow package dependency graph](./diagrams/flow-dependency-graph.drawio.svg)

> **Editable source:** [`flow-dependency-graph.drawio`](./diagrams/flow-dependency-graph.drawio) — open in [diagrams.net](https://app.diagrams.net) / the VS Code draw.io extension, or paste into a Confluence **draw.io** macro via **Extras → Edit Diagram…**. The `.drawio.svg` above renders inline _and_ is itself editable in draw.io. Arrow `A → B` reads "A depends on B".

### 3.2 Package Responsibilities

| Package                                | Side   | Purpose                                                                  | Dependencies                                           |
| -------------------------------------- | ------ | ------------------------------------------------------------------------ | ------------------------------------------------------ |
| `com.db.tws.xsight.flow.api`           | Shared | TypeScript-only contract: `FlowMessage`, `FlowEvent`, `FlowData`         | None (leaf)                                            |
| `com.db.tws.xsight.flow.core`          | Shared | Pure transformation functions (tree → positioned nodes, edges, viewport) | `api` (types only)                                     |
| `com.db.tws.xsight.flow.schema`        | Shared | Zod schemas for runtime validation of `FlowData` / `FlowDocument`        | `core`, `api`                                          |
| `com.db.tws.xsight.flow.fetch`         | Host   | HTTP loader: fetch + validate `FlowData` from a URL                      | `api`, `schema`                                        |
| `com.db.tws.xsight.flow.client`        | Host   | Embed library: `FlowProvider`, `FlowEditor`, `useFlow()`                 | `api`, `core`                                          |
| `com.db.tws.xsight.flow.components`    | Iframe | UI library: shadcn/ui components, React Flow node/edge types, theme      | `api`, `core`                                          |
| `com.db.tws.xsight.flow.valtio-logger` | Iframe | Dev-only valtio store logging utilities                                  | None (leaf)                                            |
| `com.db.tws.xsight.flow.editor`        | Iframe | Editor runtime: Valtio stores, services, providers, hooks                | `api`, `core`, `components`, `schema`, `valtio-logger` |
| `apps/main`                            | Iframe | Deployable iframe app at `/xsight-flow/`                                 | `editor`, `components`                                 |
| `com.db.tws.xsight.flow.playground`    | Host   | Dev-only host simulator                                                  | `client`, `fetch`, `data-examples`                     |
| `com.db.tws.xsight.flow.data-examples` | Shared | Hardcoded sample `FlowData` payloads                                     | `api`, `core`                                          |

### 3.3 Dependency Rules

1. `com.db.tws.xsight.flow.api` is always the **leaf** — zero runtime code, types and interfaces only, and it depends on no internal package. It is the canonical home of the shared contract types.
2. `com.db.tws.xsight.flow.core` depends only on `com.db.tws.xsight.flow.api` (for the contract types) — never on React or UI packages
3. `com.db.tws.xsight.flow.client` and `com.db.tws.xsight.flow.editor` **never depend on each other** — this is the microfrontend boundary
4. **Circular dependencies are prohibited**
5. `com.db.tws.xsight.flow.components` depends only on `com.db.tws.xsight.flow.api` and `com.db.tws.xsight.flow.core` — never on `com.db.tws.xsight.flow.editor`

---

## 4. Communication Protocol

### 4.1 Message Flow

Communication is **asymmetric**:

- **Host → Iframe**: A single message type (`FlowMessage`) containing `FlowData` + optional config
- **Iframe → Host**: Multiple typed events (`FlowEvent`) for each user action and state change

![Data load sequence: host sends FlowMessage through the iframe boundary into the editor stores and core transforms](./diagrams/mfe-sequence-data-load.drawio.svg)

> **Editable source:** [`mfe-sequence-data-load.drawio`](./diagrams/mfe-sequence-data-load.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

### 4.2 Event Flow (Iframe → Host)

![Interaction and event sequence: a user action triggers a parallel internal re-render and an external FlowEvent back to the host](./diagrams/mfe-sequence-interaction.drawio.svg)

> **Editable source:** [`mfe-sequence-interaction.drawio`](./diagrams/mfe-sequence-interaction.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

### 4.3 Message Types

**Host → Iframe: `FlowMessage`**

```typescript
interface FlowMessage {
  type: "FLOW_DATA";
  payload: {
    data: FlowData; // { nodes, flatNodes?, edges?, viewport? }
    config?: FlowConfig; // optional editor configuration
  };
}
```

**Iframe → Host: `FlowEvent`**

| Event Type         | Payload                | When                 |
| ------------------ | ---------------------- | -------------------- |
| `FLOW_LOADED`      | `{ version }`          | Editor is ready      |
| `FLOW_UPDATED`     | `{ nodes }`            | Hierarchy changed    |
| `NODE_SELECTED`    | `{ nodeId, node }`     | User selected a node |
| `NODE_DELETED`     | `{ nodeId }`           | User deleted a node  |
| `NODE_ADDED`       | `{ node, parentId? }`  | User added a node    |
| `NODE_MOVED`       | `{ nodeId, position }` | User moved a node    |
| `VIEWPORT_CHANGED` | `{ viewport }`         | Pan/zoom changed     |
| `MODE_CHANGED`     | `{ mode }`             | Editor mode changed  |
| `UNDO` / `REDO`    | `{ entry }`            | Undo/redo triggered  |
| `FLOW_ERROR`       | `{ code, message }`    | Error occurred       |

---

## 5. Data Transformation Pipeline

`com.db.tws.xsight.flow.core` transforms host data into React Flow state. This happens entirely inside the iframe.

![Transformation pipeline: HierarchyNode tree flattened into positioned FlowNodes and edges, then a viewport, fed to React Flow](./diagrams/mfe-transformation-pipeline.drawio.svg)

> **Editable source:** [`mfe-transformation-pipeline.drawio`](./diagrams/mfe-transformation-pipeline.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

**Override mechanism**: Hosts can skip derivation by providing:

- `flatNodes` — pre-positioned nodes (bypasses `flattenHierarchy`)
- `edges` — explicit edges (bypasses `deriveEdges`)
- `viewport` — exact viewport (bypasses `computeAutoFitViewport`)

---

## 6. State Management

The iframe editor uses three **Valtio** proxy stores:

![Store architecture: flow and composite actions write to three Valtio stores, which feed the canvas, toolbar, and sidebar](./diagrams/mfe-store-architecture.drawio.svg)

> **Editable source:** [`mfe-store-architecture.drawio`](./diagrams/mfe-store-architecture.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

---

## 7. Security Model

![Security boundary: messages flow host → provider → postMessage → receiver → editor and back, with origin and Zod validation](./diagrams/mfe-security-boundary.drawio.svg)

> **Editable source:** [`mfe-security-boundary.drawio`](./diagrams/mfe-security-boundary.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

| Layer                   | Mechanism                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| **Browser**             | iframe creates separate browsing context (DOM, CSS, JS isolation)                            |
| **Origin validation**   | Both sides check `event.origin` against allowlists                                           |
| **Schema validation**   | Iframe validates all incoming payloads with Zod before processing                            |
| **Types-only contract** | `com.db.tws.xsight.flow.api` has zero runtime code — no executable code crosses the boundary |
| **No eval**             | Message payloads contain data only, never executable code                                    |
| **Audit logging**       | `AuditService` logs all significant actions for compliance                                   |

---

## 8. Deployment Architecture

![Deployment architecture: production host embeds the static editor at /xsight-flow/; development uses the playground on localhost](./diagrams/mfe-deployment.drawio.svg)

> **Editable source:** [`mfe-deployment.drawio`](./diagrams/mfe-deployment.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

- **Independent deployment** — The editor is a standalone static bundle. Host apps reference it via iframe `src`. Each can be deployed, versioned, and rolled back independently.
- **URL resolution** — `FlowEditor` component resolves the iframe URL:
  - `src` prop provided → use it
  - URL contains `flow=local` → `http://localhost:5773/xsight-flow/`
  - Default → `/xsight-flow/` (production)

---

## 9. Build & Tooling

| Concern         | Tool                                  |
| --------------- | ------------------------------------- |
| Monorepo        | pnpm workspaces                       |
| App bundler     | Vite                                  |
| Library bundler | tsup                                  |
| Language        | TypeScript (strict)                   |
| UI framework    | React 19                              |
| State           | Valtio                                |
| Components      | shadcn/ui                             |
| Styling         | Tailwind CSS v4                       |
| Validation      | Zod                                   |
| Flow rendering  | React Flow (@xyflow/react)            |
| Component docs  | Storybook                             |
| Unit testing    | Vitest + React Testing Library        |
| E2E testing     | Playwright + playwright-bdd (Gherkin) |
| Linting         | ESLint                                |
| Formatting      | Prettier                              |
| Git hooks       | Husky + lint-staged                   |

---

## 10. Host Integration Guide

### Minimal Integration

```tsx
import { FlowProvider, FlowEditor, useFlow } from "com.db.tws.xsight.flow.client";

function App() {
  return (
    <FlowProvider>
      <Controls />
      <FlowEditor style={{ width: "100%", height: "600px" }} />
    </FlowProvider>
  );
}

function Controls() {
  const { sendFlowData, lastEvent, isReady } = useFlow();

  const loadFlow = () => {
    sendFlowData({
      nodes: [
        {
          id: "start",
          type: "trigger",
          label: "On Form Submit",
          data: { formId: "kyc" },
          children: [{ id: "validate", type: "action", label: "Validate", data: {} }],
        },
      ],
    });
  };

  useEffect(() => {
    if (lastEvent?.type === "NODE_SELECTED") {
      console.log("Selected:", lastEvent.payload.nodeId);
    }
  }, [lastEvent]);

  return (
    <button onClick={loadFlow} disabled={!isReady}>
      Load Flow
    </button>
  );
}
```

### Configuration Options

```typescript
<FlowProvider
  allowedOrigins={["https://editor.example.com"]}  // Security: restrict origins
>
  <FlowEditor
    src="https://editor.example.com/xsight-flow/"  // Custom editor URL
    style={{ flex: 1 }}
  />
</FlowProvider>
```

---

## 11. Glossary

| Term              | Definition                                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| **Microfrontend** | An independently deployable frontend module with its own runtime, composed into a larger application |
| **Host**          | The parent window / banking application that embeds the editor                                       |
| **Editor**        | The Flow editor microfrontend running inside an iframe                                               |
| **FlowMessage**   | The single message type the host sends to the editor (contains FlowData)                             |
| **FlowEvent**     | Typed events the editor sends back to the host                                                       |
| **FlowData**      | Node hierarchy with optional edges, viewport, and pre-positioned nodes                               |
| **HierarchyNode** | A node in the business entity tree (with optional children)                                          |
| **Valtio**        | Proxy-based reactive state management used inside the editor                                         |
| **postMessage**   | Browser API for cross-origin iframe communication                                                    |
