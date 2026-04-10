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

```mermaid
graph TB
    subgraph "Host Application (Parent Window)"
        HostApp["3rd-Party Banking App"]
        ClientLib["com.db.tws.xsight.flow.client<br/><small>FlowProvider + FlowEditor + useFlow()</small>"]
        HostApp --> ClientLib
    end

    subgraph "Iframe Boundary"
        IFrame["&lt;iframe src='/xsight-flow/'&gt;"]
    end

    subgraph "Editor Microfrontend (Iframe)"
        MRS["MessageReceiverService<br/><small>Origin + Zod validation</small>"]
        EditorProvider["EditorProvider<br/><small>Wires messages → stores</small>"]
        Stores["Valtio Stores<br/><small>flowState · editorState · historyState</small>"]
        Core["com.db.tws.xsight.flow.core<br/><small>Transformations</small>"]
        UI["FlowCanvas + Toolbar + Sidebar"]
        MRS --> EditorProvider --> Stores --> Core --> UI
    end

    ClientLib -- "FlowMessage<br/>(postMessage)" --> IFrame
    IFrame --> MRS
    UI -- "FlowEvent<br/>(postMessage)" --> ClientLib

    style IFrame fill:#f9f,stroke:#333,stroke-width:2px,stroke-dasharray: 5 5
```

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

```mermaid
graph LR
    subgraph "Leaf"
        Core["com.db.tws.xsight.flow.core<br/><small>Domain logic<br/>Types, transformations<br/>Zero dependencies</small>"]
    end

    subgraph "Contract"
        API["com.db.tws.xsight.flow.api<br/><small>Types only<br/>Zero runtime code</small>"]
    end

    subgraph "Host Side"
        Client["com.db.tws.xsight.flow.client<br/><small>FlowProvider<br/>FlowEditor<br/>useFlow()</small>"]
        Playground["com.db.tws.xsight.flow.playground<br/><small>Host simulator<br/>Dev tool</small>"]
        Examples["com.db.tws.xsight.flow.data-examples<br/><small>Sample FlowData<br/>payloads</small>"]
    end

    subgraph "Iframe Side"
        Components["com.db.tws.xsight.flow.components<br/><small>shadcn/ui + Tailwind<br/>Node types, edges<br/>Theme provider</small>"]
        Editor["com.db.tws.xsight.flow.editor<br/><small>Stores, services<br/>Providers, hooks</small>"]
        Main["apps/main<br/><small>Iframe editor app<br/>Vite · port 5773</small>"]
    end

    Core --> API
    API --> Client
    API --> Editor
    API --> Examples
    Core --> Components
    Core --> Editor
    Components --> Editor
    Client --> Playground
    Examples --> Playground
    Editor --> Main
    Components --> Main
```

### 3.2 Package Responsibilities

| Package                                | Side   | Purpose                                                                                | Dependencies                   |
| -------------------------------------- | ------ | -------------------------------------------------------------------------------------- | ------------------------------ |
| `com.db.tws.xsight.flow.core`          | Shared | Domain types, pure transformation functions (tree → positioned nodes, edges, viewport) | None (leaf)                    |
| `com.db.tws.xsight.flow.api`           | Shared | TypeScript-only contract: `FlowMessage`, `FlowEvent`, `FlowData`                       | `core` (types only)            |
| `com.db.tws.xsight.flow.client`        | Host   | Embed library: `FlowProvider`, `FlowEditor`, `useFlow()`                               | `api`, `core`                  |
| `com.db.tws.xsight.flow.components`    | Iframe | UI library: shadcn/ui components, React Flow node/edge types, theme                    | `core`                         |
| `com.db.tws.xsight.flow.editor`        | Iframe | Editor runtime: Valtio stores, services, providers, hooks                              | `api`, `core`, `components`    |
| `apps/main`                            | Iframe | Deployable iframe app at `/xsight-flow/`                                               | `editor`, `components`         |
| `com.db.tws.xsight.flow.playground`    | Host   | Dev-only host simulator                                                                | `client`, `flow-data-examples` |
| `com.db.tws.xsight.flow.data-examples` | Shared | Hardcoded sample `FlowData` payloads                                                   | `api`                          |

### 3.3 Dependency Rules

1. `com.db.tws.xsight.flow.core` is always a **leaf** — it depends on no internal packages
2. `com.db.tws.xsight.flow.api` contains **zero runtime code** — types and interfaces only
3. `com.db.tws.xsight.flow.client` and `com.db.tws.xsight.flow.editor` **never depend on each other** — this is the microfrontend boundary
4. **Circular dependencies are prohibited**
5. `com.db.tws.xsight.flow.components` depends only on `com.db.tws.xsight.flow.core` — never on `com.db.tws.xsight.flow.editor`

---

## 4. Communication Protocol

### 4.1 Message Flow

Communication is **asymmetric**:

- **Host → Iframe**: A single message type (`FlowMessage`) containing `FlowData` + optional config
- **Iframe → Host**: Multiple typed events (`FlowEvent`) for each user action and state change

```mermaid
sequenceDiagram
    participant Host as Host App
    participant Provider as FlowProvider<br/>com.db.tws.xsight.flow.client
    participant IFrame as iframe
    participant MRS as MessageReceiverService<br/>com.db.tws.xsight.flow.editor
    participant EP as EditorProvider
    participant Store as Valtio Stores
    participant Core as com.db.tws.xsight.flow.core
    participant UI as FlowCanvas

    Note over Host: User triggers data load

    Host->>Provider: sendFlowData(data, config)
    Provider->>IFrame: postMessage(FlowMessage)
    IFrame->>MRS: message event
    MRS->>MRS: Validate origin
    MRS->>MRS: Validate payload (Zod)

    alt Invalid origin or malformed payload
        MRS--xIFrame: Silently dropped
    end

    MRS->>EP: onMessage(FlowMessage)
    EP->>Store: setFlowData(data)

    Store->>Core: deriveFlowState(hierarchy)
    Core->>Core: flattenHierarchy()
    Core->>Core: deriveEdges()
    Core->>Core: computeAutoFitViewport()
    Core-->>Store: { nodes, edges, viewport }

    Store-->>UI: Reactive update (Valtio)
    UI->>UI: Render graph
```

### 4.2 Event Flow (Iframe → Host)

```mermaid
sequenceDiagram
    participant User
    participant UI as FlowCanvas
    participant Store as Valtio Store
    participant MRS as MessageReceiverService
    participant IFrame as iframe
    participant Provider as FlowProvider<br/>com.db.tws.xsight.flow.client
    participant Host as Host App

    User->>UI: Interact (select, delete, move)
    UI->>Store: Store action

    par Internal update
        Store->>Store: Re-derive state via com.db.tws.xsight.flow.core
        Store-->>UI: Re-render
    and External event
        Store->>MRS: sendEvent(FlowEvent)
        MRS->>IFrame: parent.postMessage(FlowEvent)
        IFrame->>Provider: message event
        Provider->>Provider: Validate origin
        Provider-->>Host: useFlow().lastEvent updates
    end
```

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

```mermaid
flowchart LR
    A["HierarchyNode[]<br/><small>Tree of business entities<br/>sent by host</small>"]

    A --> B["flattenHierarchy()"]
    A --> C["deriveEdges()"]

    B --> D["FlowNode[]<br/><small>Positioned nodes<br/>with x, y coordinates</small>"]

    C --> E["FlowEdge[]<br/><small>Connections from<br/>parent → child</small>"]

    D --> F["computeAutoFitViewport()"]

    F --> G["Viewport<br/><small>x, y, zoom</small>"]

    D --> H["React Flow<br/>renders graph"]
    E --> H
    G --> H
```

**Override mechanism**: Hosts can skip derivation by providing:

- `flatNodes` — pre-positioned nodes (bypasses `flattenHierarchy`)
- `edges` — explicit edges (bypasses `deriveEdges`)
- `viewport` — exact viewport (bypasses `computeAutoFitViewport`)

---

## 6. State Management

The iframe editor uses three **Valtio** proxy stores:

```mermaid
graph TB
    subgraph "Valtio Stores"
        FS["flowState<br/><small>nodes · edges · viewport<br/>selectedNodeIds</small>"]
        ES["editorState<br/><small>mode · selection<br/>panels · toolbar config</small>"]
        HS["historyState<br/><small>undo stack<br/>redo stack</small>"]
    end

    subgraph "Actions"
        FA["Flow Actions<br/><small>addNode · removeNode<br/>updatePosition · setFlowData</small>"]
        CA["Composite Actions<br/><small>deleteNodeWithHistory<br/>syncFromIframe<br/>startEditMode</small>"]
    end

    subgraph "Consumers"
        FC["FlowCanvas<br/><small>useInternalFlow()</small>"]
        TB["EditorToolbar<br/><small>useEditorToolbar()</small>"]
        SB["EditorSidebar<br/><small>useEditorSidebar()</small>"]
    end

    FA --> FS
    CA --> FS
    CA --> ES
    CA --> HS
    FS --> FC
    ES --> TB
    ES --> SB
```

---

## 7. Security Model

```mermaid
flowchart LR
    subgraph "Host Side"
        H["Host App"]
        FP["FlowProvider<br/><small>Origin validation</small>"]
    end

    subgraph "Boundary"
        PM["postMessage<br/><small>Browser-enforced<br/>origin isolation</small>"]
    end

    subgraph "Iframe Side"
        MRS["MessageReceiverService<br/><small>Origin validation<br/>+ Zod schema validation</small>"]
        ED["Editor Runtime"]
    end

    H --> FP --> PM --> MRS --> ED
    ED --> PM --> FP --> H
```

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

```mermaid
graph TB
    subgraph "Production"
        HostProd["Host Banking App<br/><small>imports com.db.tws.xsight.flow.client<br/>from npm registry</small>"]
        EditorProd["Editor App<br/><small>Static assets at<br/>/xsight-flow/</small>"]
        HostProd -- "iframe src='/xsight-flow/'" --> EditorProd
    end

    subgraph "Development"
        HostDev["Playground<br/><small>localhost:5774</small>"]
        EditorDev["Editor App<br/><small>localhost:5773</small>"]
        HostDev -- "iframe src='localhost:5773/xsight-flow/'" --> EditorDev
    end
```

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
