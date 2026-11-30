# Cross-Iframe Architecture

## Overview

The Flow editor runs inside an **iframe** embedded within a **host (parent) window**. Host applications embed the editor using the `com.db.tws.xsight.flow.client` library and communicate via `postMessage`. The iframe-side runtime (`com.db.tws.xsight.flow.editor`) receives messages, validates them, updates internal state, and sends events back to the host.

Communication is **asymmetric**:

- **Host → Iframe:** Two message types (`FlowMessage = FlowDataMessage | ExecutionStateMessage`):
  - `FLOW_DATA` — a full `FlowDocument` push (`data` flat graph, optional `config`, `parent`, `revision`, `execution`) that replaces the loaded flow and re-runs layout.
  - `EXECUTION_STATE` — a live execution overlay snapshot painted over the already-laid-out graph. Pure paint: never triggers layout, never enters the save path.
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
│  │  • Exposes sendFlowDocument() / sendExecutionState() posting       │  │
│  │    FlowMessage (FLOW_DATA | EXECUTION_STATE) to the iframe         │  │
│  │                                                                    │  │
│  │  FlowEditor (React component)                                      │  │
│  │  • Renders <iframe src="/xsight-flow/">                            │  │
│  │  • Registers iframe ref with FlowProvider                          │  │
│  │                                                                    │  │
│  │  useFlow() hook                                                    │  │
│  │  • Returns { sendFlowData, sendFlowDocument,                       │  │
│  │      sendExecutionState, lastEvent, isReady }                      │  │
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
│  │  │  • Receives the flat graph from the valtio store            │   │  │
│  │  │  • Derives React Flow node positions via ELK layout         │   │  │
│  │  │    over the explicit edges (edges are never derived)        │   │  │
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

![Inbound sequence: Host sends FlowData through the iframe to the editor, which validates, syncs the store, derives flow state, and renders.](./diagrams/cross-iframe-inbound.drawio.svg)

> **Editable source:** [`cross-iframe-inbound.drawio`](./diagrams/cross-iframe-inbound.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

### UML Sequence Diagram — Iframe → Host (Events)

![Outbound sequence: a user interaction triggers a store action that re-derives internal state locally and dispatches a FlowEvent through the iframe to the host's FlowProvider.](./diagrams/cross-iframe-outbound.drawio.svg)

> **Editable source:** [`cross-iframe-outbound.drawio`](./diagrams/cross-iframe-outbound.drawio) — open in draw.io / paste into a Confluence **draw.io** macro (Extras → Edit Diagram…).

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
│  • Exposes sendFlowData() / sendFlowDocument() /             │
│    sendExecutionState() via context                          │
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
│  • Returns { sendFlowData, sendFlowDocument,                 │
│      sendExecutionState, lastEvent, isReady }                │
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
│  • flowState — nodes/edges/viewport (document state)        │
│  • editorState — mode, selection, panels, toolbar config    │
│  • historyState — undo/redo stacks                          │
│  • executionState — live execution overlay (per-node        │
│    slices, focus, revision + superseded-focus gates);       │
│    separate from flowState so ticks repaint without         │
│    relayout and never reach the save path                   │
├─────────────────────────────────────────────────────────────┤
│  Hooks                                                       │
│  • useInternalFlow() — flow state snapshot                  │
│  • useEditor() — editor state snapshot                      │
│  • useHistory() — undo/redo state and actions               │
│  • useEditorToolbar() — toolbar-specific derived state      │
│  • usePropertiesPopover() — the anchored Properties form    │
└─────────────────────────────────────────────────────────────┘
```

---

## Message Protocol

### Host → Iframe: `FlowMessage` (two commands)

```typescript
// com.db.tws.xsight.flow.api — type definitions only

type FlowMessage = FlowDataMessage | ExecutionStateMessage;

/** Full document push — replaces the loaded flow and re-runs layout. */
interface FlowDataMessage {
  type: "FLOW_DATA";
  payload: FlowDocument;
}

interface FlowDocument {
  data: FlowData; // { nodes, edges, viewport?, mode? } — a flat graph, both required
  config?: FlowConfig; // optional editor configuration
  parent?: FlowParent; // subflow → parent navigation reference
  revision?: string; // document identity; standalone EXECUTION_STATE must echo it
  execution?: ExecutionState; // optional overlay snapshot, atomic with the document
}

/**
 * Live execution overlay push. Snapshot-replace semantics: every message is
 * the complete current execution state; a nodeId absent from `nodes` means
 * "no execution state at that node". Standalone snapshots whose `revision`
 * does not echo the loaded document's are dropped with a warning (nodeIds
 * collide across parent flows and subflows — a stale overlay would paint the
 * wrong graph). The editor validates (zod), sanitizes against the loaded
 * graph, and applies ticks coalesced to at most one per animation frame.
 */
interface ExecutionStateMessage {
  type: "EXECUTION_STATE";
  payload: ExecutionState; // { revision, nodes: Record<nodeId, NodeExecution>, focus? }
}
```

### Iframe → Host: `FlowEvent` (typed events)

The iframe sends **typed events** back to the host for every meaningful state change or user action.

```typescript
// com.db.tws.xsight.flow.api — type definitions only

type FlowEventType =
  | "FLOW_LOADED" // Editor is ready to receive data (once, on mount)
  | "FLOW_DATA_LOADED" // A FLOW_DATA payload was fully applied
  | "FLOW_UPDATED" // Node set was modified
  | "NODE_SELECTED" // User selected a node
  | "NODE_DELETED" // User deleted a node
  | "NODE_ADDED" // User added a node
  | "NODE_MOVED" // User moved a node
  | "NODE_UPDATED"
  | "EDGE_UPDATED" // Properties-panel edits
  | "NODE_SETTINGS_CLICK"
  | "NODE_LINK_STAGE_CLICK"
  | "NODE_DISPLAY_CLICK"
  | "NODE_SUBMIT_CLICK"
  | "NODE_MONITOR_CLICK"
  | "NODE_ACTION_CLICK" // Node buttons
  | "NODE_OPEN_CLICK"
  | "NODE_CLOSE"
  | "FLOW_BACK" // Subflow navigation
  | "NODE_CONTEXTS_OPEN_CLICK" // "Open full list" in a node's context preview
  | "CONTEXT_SELECTED" // User picked one execution context to focus
  | "CONTEXT_BACK" // User exited context focus
  | "VIEWPORT_CHANGED" // Viewport pan/zoom changed
  | "MODE_CHANGED" // Editor mode changed
  | "UNDO"
  | "REDO" // History
  | "FLOW_ERROR" // An error occurred
  | "FLOW_DATA_SAVED"
  | "EDIT_MODE_ENTERED"
  | "EDIT_MODE_EXITED"; // Edit mode

// Distributive discriminated union — narrowing `event.type` narrows `event.payload`.
type FlowEvent<T extends FlowEventType = FlowEventType> = {
  [K in FlowEventType]: { type: K; payload: FlowEventPayloadMap[K] };
}[T];

// Properties-form Save (edit mode — the form anchored next to the node/edge):
// the stored element after the save, plus exactly what the save changed.
interface NodeUpdatedPayload {
  nodeId: string;
  node: FixedLayoutNode;
  changes: PropertyChange[];
}
interface EdgeUpdatedPayload {
  edgeId: string;
  edge: FlowEdge;
  changes: PropertyChange[];
}
interface PropertyChange {
  field: "title" | "subTitle" | "description" | "label" | "data";
  key?: string; // the `data` key when field === "data"
  label: string; // the field's label in the form, e.g. "Title"
  previous: unknown; // stored value before (undefined = was unset)
  value: unknown; // stored value after (undefined = cleared)
}
// e.g. { type: "NODE_UPDATED", payload: { nodeId: "start", node: {…},
//   changes: [{ field: "title", label: "Title", previous: "On Form Submit", value: "Intake" }] } }
// `changes` is empty when the user pressed Save without editing anything.
```

### Why Asymmetric Communication

- **Host → Iframe is a command channel** because the host knows about domain data, not visualization. It pushes documents (`FLOW_DATA`) and, during a live run, execution overlay snapshots (`EXECUTION_STATE`).
- **Iframe → Host is multiple events** because the editor has rich interactions (selection, deletion, movement, undo/redo, context focus) that the host needs to react to individually.
- **Edges are explicit.** `FlowData` is a flat graph — `nodes` and `edges` are both required (a single-node flow passes `edges: []`). Node **positions** are always derived by ELK in `com.db.tws.xsight.flow.core`; hosts never send coordinates.
- **Viewport is local by default.** Zoom and pan are user-driven within the iframe, but hosts may include `FlowData.viewport` to restore an exact view state.
- **Execution state is an overlay, not document data.** It changes every tick of a live run, so it rides a separate message that repaints without relayout, and — because it never enters the document store — it can never be echoed back to the host on save.

### Execution-context focus round-trip

1. Editor emits `CONTEXT_SELECTED { nodeId, contextId }` when the user picks a row in a node's context preview.
2. Host answers with a focused `EXECUTION_STATE` — `focus: { contextId, label, traversedEdgeIds }` plus per-node single statuses. The editor dims nodes absent from the snapshot and edges not in `traversedEdgeIds`, and shows the "Viewing {label}" pill. A focused snapshot answering a superseded selection is dropped (rapid re-focus protection).
3. The pill's exit emits `CONTEXT_BACK { contextId }`; the host answers with the aggregate snapshot. The editor never clears focus locally — the host is authoritative.

---

## Type Definitions

### FlowData (sent by host via `com.db.tws.xsight.flow.api`)

`FlowData` is a **flat graph** — there is no node tree and no `children`. Display fields are top-level; structured node properties come from the rjsf `form` (the appendix is derived from it).

```typescript
interface FlowData {
  nodes: FlowNode[]; // required — flat authoring nodes, no positions
  edges: FlowEdge[]; // required — explicit edges (single-node flow: [])
  viewport?: Viewport; // optional — restore exact viewport
  mode?: FlowMode; // optional — "read" | "edit" | "submit"
}

interface FlowNode {
  id: string;
  type: string; // renderer type: "regular", "initiation", "subflow", …
  title: string;
  status?: string; // "success" | "running" | "failed" drive the ring; other strings render as a label
  subTitle?: string;
  description?: string;
  subflowId?: string; // subflow navigation target (subflow nodes only)
  form?: NodeForm; // rjsf schema + uiSchema; the appendix derives from it
  contextDisplay?: ContextDisplay; // declared columns for the execution-context preview
  actions?: FlowNodeAction[];
}
```

### ExecutionState (overlay, via `com.db.tws.xsight.flow.api`)

```typescript
interface ExecutionState {
  revision: string; // must echo FlowDocument.revision (standalone messages)
  nodes: Record<string, NodeExecution>; // snapshot-replace: absent id = cleared
  focus?: ExecutionFocus; // present while the flow is focused on one context
}

interface NodeExecution {
  status?: string; // focused regime: the one context's result at this node
  counts?: NodeStatusCount[]; // aggregate regime: population breakdown (host-authoritative)
  preview?: ContextRow[]; // truncated sample rows; only ContextDisplay-declared value keys render
}
```

### Derived State (internal to iframe, via `com.db.tws.xsight.flow.core`)

Node **positions** and the auto-fit **viewport** are derived inside the iframe (ELK layout over the explicit edges); edges are never derived. The execution overlay is sanitized against the loaded graph (`sanitizeExecutionState`) before it is applied.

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
    {/* Mounts the Properties form next to the selected node/edge. */}
    <FlowCanvas />
  </ThemeProvider>
</EditorProvider>;
```

---

## Message Lifecycle

### Host → Iframe (sending a document)

```
1. HOST calls useFlow().sendFlowData(data, config) or sendFlowDocument(document)
   ┌────────────────────────────────────────────────────────────────────┐
   │  FlowProvider posts FlowMessage to iframe:                         │
   │  iframe.contentWindow.postMessage({                                │
   │    type: "FLOW_DATA",                                              │
   │    payload: {                                                      │
   │      data: {                                                       │
   │        nodes: [{ id: "start", type: "initiation",                  │
   │                  title: "On Submit" }, ...],                       │
   │        edges: [{ id: "e1", source: "start", target: "validate" }], │
   │      },                                                            │
   │      config: { readOnly: false },                                  │
   │      revision: "run-42@1"          // enables execution overlays   │
   │    }                                                               │
   │  }, targetOrigin)                                                  │
   └────────────────────────────────────────────────────────────────────┘

2. com.db.tws.xsight.flow.editor MessageReceiverService receives and validates
   • Checks event.origin against allowed origins
   • Validates FlowMessage against Zod schemas (runtime)
   • Emits validated message to EditorProvider callback

3. EditorProvider dispatches to valtio store
   • Calls syncFromIframe(payload) → sanitizeFlowData → flowState updated
   • Applies config if present; records revision; applies/clears the
     execution overlay (the `execution` passenger is atomic with the doc)
   • Acks with FLOW_DATA_LOADED

4. com.db.tws.xsight.flow.core derives layout (internal)
   • applyElkLayout() → positions from the explicit edges
   • computeAutoFitViewport() → auto-fit viewport
   • Result stored in valtio flowState

5. UI renders
   • FlowCanvas renders derived nodes/edges via useInternalFlow()
   • EditorToolbar/Sidebar render based on useEditor()
```

### Host → Iframe (streaming execution state)

```
1. HOST calls useFlow().sendExecutionState({ revision, nodes, focus? })
2. MessageReceiverService validates origin + zod schema (EXECUTION_STATE)
3. use-editor-receiver routes it to syncExecutionState() — NOT setLastMessage:
   • ticks are coalesced to one application per animation frame
   • no FLOW_DATA_LOADED ack (that event marks document loads)
4. sanitizeExecutionState() drops unknown nodeIds, malformed counts/rows,
   unknown traversed edges — one console.warn summary, valid parts survive
5. applyExecutionState() gates (revision echo, superseded-focus) and applies
   snapshot-replace with per-node reference reuse → the canvas repaints
   O(changed nodes); layout and flowState never move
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

## Example: Host Sends Data, Streams Execution, Receives Events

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
  const { sendFlowDocument, sendExecutionState, lastEvent, isReady } = useFlow();

  // Send a flat-graph document; revision enables execution overlays
  const handleLoad = () => {
    sendFlowDocument({
      data: {
        nodes: [
          { id: "start", type: "initiation", title: "On Form Submit" },
          { id: "validate", type: "regular", title: "Validate Identity" },
          { id: "review", type: "regular", title: "Flag for Review" },
        ],
        edges: [
          { id: "e-start-validate", source: "start", target: "validate" },
          { id: "e-validate-review", source: "validate", target: "review", label: "flagged" },
        ],
      },
      revision: "run-42@1",
    });
  };

  // React to events from editor — FlowEvent is a distributive union,
  // so narrowing on `type` types the payload with no casts.
  useEffect(() => {
    if (!lastEvent) return;
    switch (lastEvent.type) {
      case "NODE_SELECTED":
        console.log("User selected:", lastEvent.payload.nodeId);
        break;
      case "CONTEXT_SELECTED":
        // Answer with a focused snapshot for that context
        sendExecutionState({
          revision: "run-42@1",
          nodes: { start: { status: "success" }, validate: { status: "failed" } },
          focus: {
            contextId: lastEvent.payload.contextId,
            label: "Payment #4711",
            traversedEdgeIds: ["e-start-validate"],
          },
        });
        break;
      case "FLOW_ERROR":
        console.error("Editor error:", lastEvent.payload.message);
        break;
    }
  }, [lastEvent, sendExecutionState]);

  return (
    <button onClick={handleLoad} disabled={!isReady}>
      Load Flow
    </button>
  );
}
```
