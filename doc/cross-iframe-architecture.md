# Cross-Iframe Architecture

## Overview

The Flow editor runs inside an **iframe** embedded within a **host (parent) window**. Host applications embed the editor using the `com.db.tws.xsight.flow.client` library and communicate via `postMessage`. The iframe-side runtime (`com.db.tws.xsight.flow.editor`) receives messages, validates them, updates internal state, and sends events back to the host.

Communication is **asymmetric**:

- **Host → Iframe:** A single message type (`FlowMessage`) containing `FlowData` (node hierarchy with optional edges and viewport) and optional config.
- **Iframe → Host:** Multiple typed events (`FlowEvent`) reporting state changes, user actions, and errors.

---

## High-Level Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│  HOST (Parent Window) — 3rd-party application                            │
│                                                                          │
│  Uses com.db.tws.xsight.flow.client to embed and communicate with the editor.             │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  FlowProvider (React context)                                      │  │
│  │                                                                    │  │
│  │  • Manages postMessage listener for incoming FlowEvent             │  │
│  │  • Tracks iframe readiness via FLOW_LOADED event                   │  │
│  │  • Validates event origin against allowedOrigins                   │  │
│  │  • Exposes sendFlowData() to post FlowMessage to iframe           │  │
│  │                                                                    │  │
│  │  FlowEditor (React component)                                      │  │
│  │  • Renders <iframe src="/xsight-flow/">                            │  │
│  │  • Registers iframe ref with FlowProvider                          │  │
│  │                                                                    │  │
│  │  useFlow() hook                                                    │  │
│  │  • Returns { sendFlowData, lastEvent, isReady }                   │  │
│  └────────┬───────────────────────────────────────────────┬───────────┘  │
│           │                                               ▲              │
│           │  FlowMessage (postMessage)                    │ FlowEvent    │
│           ▼                                               │ (postMessage)│
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │
│  │                    <iframe src="/xsight-flow/">                    │  │
│  │                                                                    │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │  LAYER 1: com.db.tws.xsight.flow.editor — MessageReceiverService             │   │  │
│  │  │                                                             │   │  │
│  │  │  • window.addEventListener("message", handler)              │   │  │
│  │  │  • Validates origin against allowed origins list            │   │  │
│  │  │  • Validates FlowMessage payload with Zod schemas           │   │  │
│  │  │  • Emits validated FlowMessage to subscribers               │   │  │
│  │  │  • sendEvent(FlowEvent) posts events to host                │   │  │
│  │  └──────────────────────────┬──────────────────────────────────┘   │  │
│  │                             │                                      │  │
│  │                             │  validated FlowMessage               │  │
│  │                             ▼                                      │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │  LAYER 2: com.db.tws.xsight.flow.editor — EditorProvider                     │   │  │
│  │  │                                                             │   │  │
│  │  │  • Creates MessageReceiverService on mount                  │   │  │
│  │  │  • Wires incoming FlowMessage to valtio store actions       │   │  │
│  │  │  • Sends FLOW_LOADED event on mount                         │   │  │
│  │  │  • Manages lifecycle (cleanup on unmount)                   │   │  │
│  │  └──────────────────────────┬──────────────────────────────────┘   │  │
│  │                             │                                      │  │
│  │                             │  node hierarchy stored in valtio     │  │
│  │                             ▼                                      │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │  LAYER 3: com.db.tws.xsight.flow.core — Node-to-Flow transformation          │   │  │
│  │  │                                                             │   │  │
│  │  │  • Receives node hierarchy from valtio store                │   │  │
│  │  │  • Derives React Flow nodes (Node[]) with positions/layout  │   │  │
│  │  │  • Derives React Flow edges (Edge[]) from parent→child      │   │  │
│  │  │  • Computes viewport (auto-fit, zoom, pan)                  │   │  │
│  │  └──────────┬───────────────────────────────┬──────────────────┘   │  │
│  │             │                               │                      │  │
│  │             ▼                               ▼                      │  │
│  │  ┌──────────────────────┐    ┌──────────────────────────────┐     │  │
│  │  │  FlowCanvas          │    │  EditorToolbar + Sidebar     │     │  │
│  │  │                      │    │                              │     │  │
│  │  │  • Reads derived     │    │  • Reads editor state from   │     │  │
│  │  │    nodes and edges   │    │    useEditor()               │     │  │
│  │  │    from              │    │  • Renders toolbar, panels,  │     │  │
│  │  │    useInternalFlow() │    │    and node property editors │     │  │
│  │  │  • Renders the node  │    │  • User actions update node  │     │  │
│  │  │    graph visually    │    │    hierarchy → events sent   │     │  │
│  │  │  • Handles viewport  │    │    back to host              │     │  │
│  │  │    pan/zoom          │    │                              │     │  │
│  │  └──────────────────────┘    └──────────────────────────────┘     │  │
│  │                                                                    │  │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## UML Sequence Diagram — Host → Iframe → Render

```plantuml
@startuml
participant "Host App\ncom.db.tws.xsight.flow.client" as Host
participant "FlowProvider" as Provider
participant "<iframe>" as Iframe
participant "MessageReceiverService\ncom.db.tws.xsight.flow.editor" as MRS
participant "EditorProvider" as EP
participant "Valtio Store\n(flowState)" as Store
participant "com.db.tws.xsight.flow.core\nderiveFlowState()" as Core
participant "FlowCanvas + Editor" as UI

note over Host : User triggers sendFlowData()

Host -> Provider : sendFlowData(data, config)
activate Provider
Provider -> Iframe : postMessage(FlowMessage, origin)
activate Iframe
Iframe -> MRS : message event fires
activate MRS

MRS -> MRS : Validate origin against allowlist
MRS -> MRS : Validate FlowMessage with Zod schema

alt Invalid origin or malformed payload
    MRS --> Iframe : silently dropped
end

MRS -> EP : onMessage callback(FlowMessage)
activate EP
EP -> Store : syncFromIframe(payload.data)
activate Store
EP -> EP : Apply config if present

note over Core : com.db.tws.xsight.flow.core derives\nedges, positions, viewport\nfrom node hierarchy

Store -> Core : node hierarchy changed
activate Core
Core -> Core : flattenHierarchy() -> Node[] with positions
Core -> Core : deriveEdges() -> Edge[] from parent->child
Core -> Core : computeAutoFitViewport()

par Render Canvas
    Core -> UI : useInternalFlow() -> { nodes, edges, viewport }
    activate UI
    UI -> UI : Render node graph, apply viewport
else Render Editor
    Core -> UI : useEditor() -> { mode, config, selection }
    UI -> UI : Render toolbar, panels, node editors
end

deactivate UI
deactivate Core
deactivate Store
deactivate EP
deactivate MRS
deactivate Iframe
deactivate Provider
@enduml
```

### UML Sequence Diagram — Iframe → Host (Events)

```plantuml
@startuml
participant "User" as User
participant "FlowCanvas / Editor" as UI
participant "Valtio Store\n(flowState)" as Store
participant "com.db.tws.xsight.flow.core\nderiveFlowState()" as Core
participant "MessageReceiverService\ncom.db.tws.xsight.flow.editor" as MRS
participant "<iframe>" as Iframe
participant "FlowProvider\ncom.db.tws.xsight.flow.client" as Provider
participant "Host App" as Host

User -> UI : Interacts (edit, delete, select, move)
activate UI
UI -> Store : Store action (e.g., deleteNodeWithHistory)
activate Store

note over Core : Internal state (edges, viewport)\nre-derived automatically—\nNOT sent to host

Store -> Core : Re-derive edges, positions, viewport
activate Core
Core --> UI : UI re-renders with new derived state
deactivate Core

Store -> MRS : Action triggers event dispatch
activate MRS
MRS -> Iframe : window.parent.postMessage(FlowEvent, origin)
activate Iframe

Iframe -> Provider : message event fires
activate Provider
Provider -> Provider : Validate origin
Provider -> Provider : Update lastEvent state
Provider -> Host : useFlow().lastEvent updates
activate Host

note over Host : Host reacts to event\n(e.g., NODE_SELECTED, FLOW_UPDATED)

deactivate Host
deactivate Provider
deactivate Iframe
deactivate MRS
deactivate Store
deactivate UI
@enduml
```

---

## Package Responsibilities

### Host-Side: `com.db.tws.xsight.flow.client`

The library that 3rd-party host applications import. Zero knowledge of editor internals.

```
┌─────────────────────────────────────────────────────────────┐
│  FlowProvider (React context provider)                       │
│  • Listens for FlowEvent messages from iframe               │
│  • Validates event.origin against allowedOrigins             │
│  • Tracks isReady (set true on FLOW_LOADED event)           │
│  • Exposes sendFlowData() via context                       │
│  • Manages iframe ref for postMessage targeting              │
├─────────────────────────────────────────────────────────────┤
│  FlowEditor (React component)                                │
│  • Renders <iframe> element                                  │
│  • Default src: /xsight-flow/ (or localhost:5773 if local)  │
│  • Registers ref with FlowProvider                           │
│  • Passes through style/className props                      │
├─────────────────────────────────────────────────────────────┤
│  useFlow() (React hook)                                      │
│  • Consumes FlowContext                                      │
│  • Returns { sendFlowData, lastEvent, isReady }             │
│  • The only public API for host application code            │
└─────────────────────────────────────────────────────────────┘
```

### Iframe-Side: `com.db.tws.xsight.flow.editor`

The full editor runtime inside the iframe. Manages all state, services, and UI.

```
┌─────────────────────────────────────────────────────────────┐
│  MessageReceiverService (class — framework-agnostic)         │
│  • Listens for postMessage events from host                 │
│  • Validates origin against allowed origins list            │
│  • Validates FlowMessage payload with Zod schemas           │
│  • onMessage(callback) — subscribe to validated messages    │
│  • sendEvent(FlowEvent) — post typed events to host         │
│  • destroy() — cleanup listeners                            │
├─────────────────────────────────────────────────────────────┤
│  EditorProvider (React context provider)                     │
│  • Creates MessageReceiverService on mount                  │
│  • Wires incoming FlowMessage → syncFromIframe() action     │
│  • Sends FLOW_LOADED event on mount (signals readiness)     │
│  • Cleans up service on unmount                             │
├─────────────────────────────────────────────────────────────┤
│  Valtio Stores                                               │
│  • flowState — node hierarchy, derived nodes/edges/viewport │
│  • editorState — mode, selection, panels, toolbar config    │
│  • historyState — undo/redo stacks                          │
├─────────────────────────────────────────────────────────────┤
│  Hooks                                                       │
│  • useInternalFlow() — flow state snapshot                  │
│  • useEditor() — editor state snapshot                      │
│  • useHistory() — undo/redo state and actions               │
│  • useEditorToolbar() — toolbar-specific derived state      │
│  • useEditorSidebar() — sidebar-specific derived state      │
└─────────────────────────────────────────────────────────────┘
```

---

## Message Protocol

### Host → Iframe: `FlowMessage` (single command)

The host sends a **single message type** containing `FlowData` and optional config. `FlowData` wraps the node hierarchy with optional edges and viewport — when omitted, they are derived from the hierarchy by `com.db.tws.xsight.flow.core`.

```typescript
// com.db.tws.xsight.flow.api — type definitions only

interface FlowMessage {
  type: "FLOW_DATA";
  payload: FlowMessagePayload;
}

interface FlowMessagePayload {
  data: FlowData; // { nodes, edges?, viewport? }
  config?: FlowConfig; // optional editor configuration
}
```

### Iframe → Host: `FlowEvent` (typed events)

The iframe sends **typed events** back to the host for every meaningful state change or user action.

```typescript
// com.db.tws.xsight.flow.api — type definitions only

type FlowEventType =
  | "FLOW_LOADED" // Editor is ready to receive data
  | "FLOW_UPDATED" // Node hierarchy was modified
  | "NODE_SELECTED" // User selected a node
  | "NODE_DELETED" // User deleted a node
  | "NODE_ADDED" // User added a node
  | "NODE_MOVED" // User moved a node
  | "VIEWPORT_CHANGED" // Viewport pan/zoom changed
  | "MODE_CHANGED" // Editor mode changed (select/pan/connect)
  | "UNDO" // User triggered undo
  | "REDO" // User triggered redo
  | "FLOW_ERROR"; // An error occurred

interface FlowEvent<T extends FlowEventType = FlowEventType> {
  type: T;
  payload: FlowEventPayloadMap[T];
}
```

### Why Asymmetric Communication

- **Host → Iframe is a single command** because the host knows about domain data, not visualization. It sends a tree of business entities and optional config.
- **Iframe → Host is multiple events** because the editor has rich interactions (selection, deletion, movement, undo/redo) that the host needs to react to individually.
- **Edges are derived by default.** `com.db.tws.xsight.flow.core` derives `Edge[]` from parent→child relationships. Hosts may optionally include explicit edges in `FlowData.edges` to override the derived edges.
- **Viewport is local by default.** Zoom and pan are user-driven within the iframe, but hosts may include `FlowData.viewport` to restore an exact view state.

---

## Type Definitions

### Node Hierarchy (shared via `com.db.tws.xsight.flow.core`)

```typescript
/** A single node in the hierarchy. Children define the tree structure. */
interface HierarchyNode {
  id: string;
  type: string; // domain type: "action", "condition", "trigger", etc.
  label: string;
  data: Record<string, unknown>; // domain-specific properties
  children?: HierarchyNode[]; // child nodes — defines the tree/edge structure
}

/** Optional configuration the host can send alongside the hierarchy. */
interface FlowConfig {
  theme?: string;
  readOnly?: boolean;
  toolbar?: ToolbarConfig;
}
```

### FlowData (sent by host via `com.db.tws.xsight.flow.api`)

```typescript
interface FlowData {
  nodes: HierarchyNode[]; // required — the node hierarchy
  edges?: FlowEdge[]; // optional — override derived edges
  viewport?: Viewport; // optional — restore exact viewport
}
```

When `edges` or `viewport` are omitted, `com.db.tws.xsight.flow.core` derives them from the node hierarchy.

### Derived State (internal to iframe, via `com.db.tws.xsight.flow.core`)

```typescript
// Computed by com.db.tws.xsight.flow.core — used when FlowData.edges or FlowData.viewport are not provided

interface DerivedFlowState {
  nodes: ReactFlowNode[]; // Flattened with computed positions
  edges: ReactFlowEdge[]; // Derived from parent→child relationships
  viewport: Viewport; // Auto-fitted to current layout
}

function deriveFlowState(hierarchy: HierarchyNode[]): DerivedFlowState {
  const nodes = flattenHierarchy(hierarchy);
  const edges = deriveEdges(hierarchy);
  const viewport = computeAutoFitViewport(nodes);
  return { nodes, edges, viewport };
}
```

---

## Provider Nesting

### Host-Side (3rd-party application)

```tsx
// Uses com.db.tws.xsight.flow.client
import { FlowProvider, FlowEditor, useFlow } from "com.db.tws.xsight.flow.client";

<FlowProvider allowedOrigins={["https://editor.bank.example.com"]}>
  <HostControls /> {/* Uses useFlow() to send data / receive events */}
  <FlowEditor style={{ flex: 1 }} /> {/* Renders <iframe> */}
</FlowProvider>;
```

### Iframe-Side (`apps/main`)

```tsx
// Uses com.db.tws.xsight.flow.editor and com.db.tws.xsight.flow.components
import { EditorProvider } from "com.db.tws.xsight.flow.editor";
import { ThemeProvider } from "com.db.tws.xsight.flow.components";

<EditorProvider allowedOrigins={["https://host.bank.example.com"]}>
  <ThemeProvider>
    <EditorToolbar />
    <FlowCanvas />
    <EditorSidebar />
  </ThemeProvider>
</EditorProvider>;
```

---

## Message Lifecycle

### Host → Iframe (sending data)

```
1. HOST calls useFlow().sendFlowData(data, config)
   ┌────────────────────────────────────────────────────────────────────┐
   │  FlowProvider posts FlowMessage to iframe:                         │
   │  iframe.contentWindow.postMessage({                                │
   │    type: "FLOW_DATA",                                              │
   │    payload: {                                                      │
   │      data: {                                                       │
   │        nodes: [{ id: "start", type: "trigger", label: "On Submit",│
   │          data: { formId: "kyc" }, children: [...] }],              │
   │      },                                                            │
   │      config: { readOnly: false }                                   │
   │    }                                                               │
   │  }, targetOrigin)                                                  │
   └────────────────────────────────────────────────────────────────────┘

2. com.db.tws.xsight.flow.editor MessageReceiverService receives and validates
   • Checks event.origin against allowed origins
   • Validates FlowMessage against Zod schemas (runtime)
   • Emits validated message to EditorProvider callback

3. EditorProvider dispatches to valtio store
   • Calls syncFromIframe(payload.data) → flowState.hierarchy updated
   • Applies config if present → editorState updated

4. com.db.tws.xsight.flow.core derives React Flow state (internal)
   • flattenHierarchy() → React Flow Node[] with computed positions
   • deriveEdges() → Edge[] from parent→child relationships
   • computeAutoFitViewport() → auto-fit viewport
   • Result stored in valtio flowState

5. UI renders
   • FlowCanvas renders derived nodes/edges via useInternalFlow()
   • EditorToolbar/Sidebar render based on useEditor()
```

### Iframe → Host (sending events)

```
1. User interacts with editor (e.g., selects a node)
       │
       ▼
2. Store action executes (e.g., selectNode(nodeId))
       │
       ├──────────────────────────────────────────────────┐
       │ (internal)                                       │ (external)
       ▼                                                  ▼
3. com.db.tws.xsight.flow.core re-derives                        4. MessageReceiverService.sendEvent()
   edges, positions, viewport                      posts FlowEvent to host:
   → UI re-renders                                 window.parent.postMessage({
                                                     type: "NODE_SELECTED",
                                                     payload: { nodeId, node }
                                                   }, targetOrigin)
                                                         │
                                                         ▼
                                                5. HOST FlowProvider receives event
                                                   • Validates origin
                                                   • Updates lastEvent state
                                                   • useFlow().lastEvent reflects
                                                     the NODE_SELECTED event
```

---

## Iframe URL Resolution

`FlowEditor` uses smart defaults for the iframe `src`:

| Condition                                    | URL                                  |
| -------------------------------------------- | ------------------------------------ |
| `src` prop provided                          | Uses the provided URL                |
| `window.location.href` contains `flow=local` | `http://localhost:5773/xsight-flow/` |
| Default                                      | `/xsight-flow/`                      |

This allows development against a locally running editor app while production deployments use the relative path.

---

## Security

- **Origin validation (both directions):**
  - **Iframe-side:** `MessageReceiverService` checks `event.origin` against `allowedOrigins` before processing any `FlowMessage`. Unknown origins are silently dropped.
  - **Host-side:** `FlowProvider` checks `event.origin` against `allowedOrigins` before processing any `FlowEvent`.
- **Message schema validation:** `MessageReceiverService` validates incoming `FlowMessage` payloads against Zod schemas at runtime. Malformed messages are rejected before reaching stores.
- **No `eval` or dynamic code execution:** Message payloads contain data only, never executable code.
- **`sandbox` attribute:** The host can further restrict the iframe using the HTML `sandbox` attribute if needed.
- **Types-only contract:** `com.db.tws.xsight.flow.api` contains zero runtime code — it defines only TypeScript types and interfaces. All runtime validation lives in `com.db.tws.xsight.flow.editor` (Zod schemas).

---

## Edge Derivation Example

```typescript
// com.db.tws.xsight.flow.core — internal transformation

function deriveEdges(hierarchy: HierarchyNode[]): ReactFlowEdge[] {
  const edges: ReactFlowEdge[] = [];

  function walk(nodes: HierarchyNode[], parentId?: string) {
    for (const node of nodes) {
      if (parentId) {
        edges.push({
          id: `${parentId}->${node.id}`,
          source: parentId,
          target: node.id,
        });
      }
      if (node.children?.length) {
        walk(node.children, node.id);
      }
    }
  }

  walk(hierarchy);
  return edges;
}
```

---

## Example: Host Sends Data, Receives Events

```typescript
// Host application using com.db.tws.xsight.flow.client
import { FlowProvider, FlowEditor, useFlow } from "com.db.tws.xsight.flow.client";

function HostApp() {
  return (
    <FlowProvider allowedOrigins={["https://editor.bank.example.com"]}>
      <Controls />
      <FlowEditor style={{ flex: 1 }} />
    </FlowProvider>
  );
}

function Controls() {
  const { sendFlowData, lastEvent, isReady } = useFlow();

  // Send node hierarchy to editor
  const handleLoad = () => {
    sendFlowData({
      nodes: [
        {
          id: "start",
          type: "trigger",
          label: "On Form Submit",
          data: { formId: "kyc-form" },
          children: [
            {
              id: "validate",
              type: "action",
              label: "Validate Identity",
              data: { service: "id-verification" },
              children: [
                { id: "approved", type: "condition", label: "Is Approved?", data: {} },
                { id: "rejected", type: "action", label: "Flag for Review", data: {} },
              ],
            },
          ],
        },
      ],
    });
  };

  // React to events from editor
  useEffect(() => {
    if (!lastEvent) return;
    switch (lastEvent.type) {
      case "NODE_SELECTED":
        console.log("User selected:", lastEvent.payload.nodeId);
        break;
      case "FLOW_UPDATED":
        console.log("Hierarchy changed:", lastEvent.payload.nodes);
        break;
      case "FLOW_ERROR":
        console.error("Editor error:", lastEvent.payload.message);
        break;
    }
  }, [lastEvent]);

  return (
    <button onClick={handleLoad} disabled={!isReady}>
      Load Flow
    </button>
  );
}
```
