 # Cross-Iframe Architecture

## Overview

The Flow application runs inside an **internal iframe** embedded within a **host (parent) window**. The host controls what the Flow app renders by sending structured messages via `postMessage`. The internal iframe receives these messages, processes them through a layered provider architecture, and renders a React Flow canvas with an Editor.

---

## High-Level Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│  HOST (Parent Window)                                                    │
│                                                                          │
│  Any external application or page that embeds Flow.                      │
│  Sends a single message type containing the node hierarchy.              │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  postMessage(FlowMessage)                                          │  │
│  │                                                                    │  │
│  │  Single payload type — FlowMessagePayload:                         │  │
│  │   • nodes: NodeHierarchy — tree of nodes with parent/children      │  │
│  │   • config?: editor settings, theme, read-only mode                │  │
│  │                                                                    │  │
│  │  Edges, viewport, and layout are NOT in the payload.               │  │
│  │  They are internal concerns derived by packages/core.              │  │
│  └────────────────────────────┬───────────────────────────────────────┘  │
│                               │                                          │
│                               │  window.postMessage()                    │
│                               ▼                                          │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │
│  │                    <iframe src="/flow">                            │  │
│  │                                                                    │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │  LAYER 1: packages/api — Cross-Iframe API                  │   │  │
│  │  │                                                             │   │  │
│  │  │  • window.addEventListener("message", handler)              │   │  │
│  │  │  • Validates origin against allowed origins list            │   │  │
│  │  │  • Deserializes and validates FlowMessagePayload            │   │  │
│  │  │  • Emits typed FlowMessage event                            │   │  │
│  │  │  • Provides sendMessage() to post replies back to host      │   │  │
│  │  └──────────────────────────┬──────────────────────────────────┘   │  │
│  │                             │                                      │  │
│  │                             │  validated FlowMessage               │  │
│  │                             ▼                                      │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │  LAYER 2: packages/client — CrossIframeProvider             │   │  │
│  │  │                                                             │   │  │
│  │  │  • Dispatches FlowMessage to valtio store actions           │   │  │
│  │  │  • Exposes useCrossIframe() hook: { lastEvent, send }      │   │  │
│  │  └──────────────────────────┬──────────────────────────────────┘   │  │
│  │                             │                                      │  │
│  │                             │  node hierarchy stored in valtio     │  │
│  │                             ▼                                      │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │  LAYER 3: packages/core — Node-to-Flow transformation      │   │  │
│  │  │                                                             │   │  │
│  │  │  • Receives node hierarchy from valtio store                │   │  │
│  │  │  • Derives React Flow nodes (Node[]) with positions/layout  │   │  │
│  │  │  • Derives React Flow edges (Edge[]) from parent→child      │   │  │
│  │  │  • Computes viewport (auto-fit, zoom, pan)                  │   │  │
│  │  │  • Derives editor configuration                             │   │  │
│  │  └──────────┬───────────────────────────────┬──────────────────┘   │  │
│  │             │                               │                      │  │
│  │             ▼                               ▼                      │  │
│  │  ┌──────────────────────┐    ┌──────────────────────────────┐     │  │
│  │  │  React Flow Canvas   │    │  Editor (packages/editor)    │     │  │
│  │  │                      │    │                              │     │  │
│  │  │  • Reads derived     │    │  • Reads editor config from  │     │  │
│  │  │    nodes and edges   │    │    useCoreEditor()           │     │  │
│  │  │    from useCoreFlow()│    │  • Renders toolbar, panels,  │     │  │
│  │  │  • Renders the node  │    │    and node property editors │     │  │
│  │  │    graph visually    │    │  • User actions update node  │     │  │
│  │  │  • Handles viewport  │    │    hierarchy → sent back to  │     │  │
│  │  │    pan/zoom          │    │    host via postMessage       │     │  │
│  │  └──────────────────────┘    └──────────────────────────────┘     │  │
│  │                                                                    │  │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## UML Sequence Diagram — Host → Iframe → Render

```mermaid
sequenceDiagram
    participant Host as Host (Parent Window)
    participant API as packages/api<br/>Cross-Iframe API
    participant Service as CrossIframeService
    participant Context as CrossIframeProvider<br/>(Context)
    participant Store as Valtio Store<br/>(flowState)
    participant CoreTransform as packages/core<br/>Node→Flow Transform
    participant RF as React Flow Canvas
    participant Editor as Editor

    Note over Host: User triggers action in host app

    Host->>+API: window.postMessage(FlowMessage)
    API->>API: Validate origin against allowlist
    API->>API: Validate FlowMessagePayload<br/>(node hierarchy + optional config)

    alt Invalid origin or malformed payload
        API-->>Host: silently dropped
    end

    API->>+Service: emit(FlowMessage)
    Service->>Service: Notify subscribers

    Service->>+Context: onMessage(FlowMessage)
    Context->>+Store: setNodeHierarchy(payload.nodes)

    Note over CoreTransform: packages/core derives<br/>edges, positions, viewport<br/>from node hierarchy

    Store->>+CoreTransform: node hierarchy changed
    CoreTransform->>CoreTransform: Derive Edge[] from parent→child relationships
    CoreTransform->>CoreTransform: Compute Node[] positions (layout algorithm)
    CoreTransform->>CoreTransform: Compute viewport (auto-fit)
    CoreTransform->>CoreTransform: Derive editor config

    par Render React Flow
        CoreTransform->>+RF: useCoreFlow() → { nodes, edges, viewport }
        RF->>RF: Render node graph, apply viewport
        RF-->>-CoreTransform: done
    and Render Editor
        CoreTransform->>+Editor: useCoreEditor() → { config, mode, selection }
        Editor->>Editor: Render toolbar, panels, node editors
        Editor-->>-CoreTransform: done
    end

    deactivate CoreTransform
    deactivate Store
    deactivate Context
    deactivate Service
    deactivate API
```

### UML Sequence Diagram — Iframe → Host (Reverse Flow)

```mermaid
sequenceDiagram
    participant User as User
    participant RF as React Flow Canvas
    participant Store as Valtio Store<br/>(flowState)
    participant CoreTransform as packages/core<br/>Node→Flow Transform
    participant Service as CrossIframeService
    participant API as packages/api<br/>Cross-Iframe API
    participant Host as Host (Parent Window)

    User->>+RF: Modifies node (edit label, reorder, etc.)
    RF->>+Store: Update node hierarchy in valtio store

    Note over CoreTransform: Internal state (edges, viewport)<br/>re-derived automatically—<br/>NOT sent to host

    Store->>+CoreTransform: Re-derive edges, positions, viewport
    CoreTransform-->>-RF: UI re-renders with new derived state

    Store->>+Service: subscribe() fires — node hierarchy changed
    Service->>+API: sendMessage(FlowMessage with updated node hierarchy)
    API->>API: Serialize FlowMessage
    API->>+Host: window.parent.postMessage(FlowMessage, origin)
    Host->>Host: Process updated node hierarchy

    deactivate Host
    deactivate API
    deactivate Service
    deactivate Store
    deactivate RF
```

---

## Service → Context → Hook Pattern

Each cross-iframe feature in `packages/client` follows this layered pattern:

```
┌─────────────────────────────────────────────────────────────┐
│  CrossIframeService (class)                                  │
│  Framework-agnostic. Owns the postMessage listener.          │
│  Methods: subscribe(), send(), destroy()                     │
│  Testable in isolation — no React dependency.                │
├─────────────────────────────────────────────────────────────┤
│  CrossIframeContext + CrossIframeProvider (React context)     │
│  Creates and owns a CrossIframeService instance.             │
│  Bridges service events into React state (useState/useRef).  │
│  Handles cleanup on unmount.                                 │
├─────────────────────────────────────────────────────────────┤
│  useCrossIframe() (React hook)                               │
│  Consumes CrossIframeContext.                                 │
│  Returns { messages, lastEvent, send }.                      │
│  The only public API for components and other hooks.         │
└─────────────────────────────────────────────────────────────┘
```

---

## Single Message Type — FlowMessage

The cross-iframe contract uses a **single message type** with a **single payload shape**. The payload contains only the **node hierarchy** — a tree of domain nodes with parent/child relationships. Everything else (edges, viewport, positions, layout) is an internal concern derived by `packages/core` inside the iframe.

### Why a Single Payload

- **The host knows about domain data, not visualization.** The host sends a tree of business entities (e.g., workflow steps, decision branches). It should not know about React Flow edges, viewport coordinates, or layout algorithms.
- **Edges are implicit.** A parent→child relationship in the node hierarchy IS the edge. `packages/core` derives `Edge[]` from the tree structure.
- **Viewport and layout are local.** Zoom, pan, and node positioning are user-driven within the iframe. The host has no reason to set or receive them.
- **Single payload = simpler contract.** One schema to validate, one type to version, one shape to document.

### Type Definitions

```typescript
// packages/api — message types

/** A single node in the hierarchy. Children define the tree structure. */
interface HierarchyNode {
  id: string;
  type: string;                    // domain type: "action", "condition", "trigger", etc.
  label: string;
  data: Record<string, unknown>;   // domain-specific properties
  children?: HierarchyNode[];      // child nodes — defines the tree/edge structure
}

/** Optional configuration the host can send alongside the hierarchy. */
interface FlowConfig {
  theme?: string;
  readOnly?: boolean;
  toolbar?: ToolbarConfig;
}

/** The single payload type for all iframe messages. */
interface FlowMessagePayload {
  nodes: HierarchyNode[];          // root-level nodes (the tree)
  config?: FlowConfig;             // optional editor configuration
}

/** The single message type sent via postMessage. */
interface FlowMessage {
  type: "FLOW_DATA";
  payload: FlowMessagePayload;
}
```

### What `packages/core` Derives Internally

The following are **never part of the iframe payload** — they are computed by `packages/core` from the node hierarchy:

```typescript
// packages/core — internal transformation (NOT exposed to iframe API)

interface DerivedFlowState {
  /** React Flow nodes with computed positions from layout algorithm */
  nodes: ReactFlowNode[];
  /** React Flow edges derived from parent→child relationships in HierarchyNode */
  edges: ReactFlowEdge[];
  /** Viewport auto-fitted to the current node layout */
  viewport: { x: number; y: number; zoom: number };
}

/**
 * Pure function: transforms the node hierarchy into React Flow state.
 * This is the boundary between the external API (HierarchyNode[]) and
 * the internal visualization (React Flow nodes/edges/viewport).
 */
function deriveFlowState(hierarchy: HierarchyNode[]): DerivedFlowState {
  const nodes = flattenHierarchy(hierarchy);   // recursive flatten with positions
  const edges = deriveEdges(hierarchy);         // parent.id → child.id for each parent→child
  const viewport = computeAutoFitViewport(nodes);
  return { nodes, edges, viewport };
}
```

### Edge Derivation Example

```typescript
// packages/core — edge derivation (internal)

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

### Example: Host Sends Node Hierarchy

```typescript
// Host application sends the node tree — no edges, no viewport, no positions
window.postMessage({
  type: "FLOW_DATA",
  payload: {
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
              {
                id: "approved",
                type: "condition",
                label: "Is Approved?",
                data: { field: "status", operator: "eq", value: "approved" },
                children: [
                  { id: "notify-success", type: "action", label: "Send Approval Email", data: {} },
                ],
              },
              {
                id: "rejected",
                type: "action",
                label: "Flag for Review",
                data: { queue: "manual-review" },
              },
            ],
          },
        ],
      },
    ],
    config: {
      readOnly: false,
      theme: "light",
    },
  },
}, "https://flow.bank.example.com");

// Inside the iframe, packages/core automatically derives:
// - 5 React Flow nodes with computed positions (layout algorithm)
// - 4 React Flow edges: start→validate, validate→approved, validate→rejected,
//   approved→notify-success
// - Auto-fitted viewport
```

---

## Provider Nesting (inside the iframe)

```tsx
// apps/main — App.tsx
<CrossIframeProvider allowedOrigins={["https://host.example.com"]}>
  <CoreProvider>
    <ThemeProvider>
      <FlowCanvas />    {/* React Flow — reads useCoreFlow() */}
      <Editor />         {/* Editor UI — reads useCoreEditor() */}
    </ThemeProvider>
  </CoreProvider>
</CrossIframeProvider>
```

---

## Message Lifecycle

```
1. HOST sends postMessage with node hierarchy
   ┌────────────────────────────────────────────────────────────────────┐
   │  window.postMessage({                                              │
   │    type: "FLOW_DATA",                                              │
   │    payload: {                                                      │
   │      nodes: [                                                      │
   │        { id: "start", type: "trigger", label: "On Submit",         │
   │          data: { formId: "kyc" },                                  │
   │          children: [                                               │
   │            { id: "validate", type: "action", label: "Validate",    │
   │              data: {}, children: [...] }                           │
   │          ]                                                         │
   │        }                                                           │
   │      ],                                                            │
   │      config: { readOnly: false }                                   │
   │    }                                                               │
   │  }, "https://flow.bank.example.com")                               │
   └────────────────────────────────────────────────────────────────────┘

2. packages/api receives and validates
   • Checks event.origin against allowed origins
   • Validates FlowMessagePayload against Zod schema (runtime)
   • Emits validated FlowMessage

3. CrossIframeProvider dispatches to valtio store
   • Calls setNodeHierarchy(payload.nodes) on flowState
   • Applies config if present

4. packages/core derives React Flow state (internal)
   • Flattens HierarchyNode[] → React Flow Node[] with computed positions
   • Derives Edge[] from parent→child relationships
   • Computes auto-fit viewport
   • Derives editor configuration

5. UI renders
   • React Flow canvas renders the derived node/edge graph
   • Editor renders toolbars and panels based on derived config
```

---

## Reverse Flow (iframe → host)

```
User modifies node hierarchy (edit label, reorder children, delete node)
       │
       ▼
  Valtio store action updates node hierarchy
       │
       ├──────────────────────────────────────────────────┐
       │ (internal)                                       │ (external)
       ▼                                                  ▼
  packages/core re-derives edges,              subscribe() fires —
  positions, viewport from updated             sends updated node hierarchy
  hierarchy → UI re-renders                    back to host via postMessage
                                                         │
                                                         ▼
                                               HOST receives FlowMessage
                                               with updated node hierarchy
                                               (NO edges, NO viewport —
                                                those are internal)
```

---

## Security

- **Origin validation** — every incoming message is checked against a configurable allowlist of trusted origins. Messages from unknown origins are silently dropped.
- **Message schema validation** — payloads are validated against TypeScript-defined schemas at runtime. Malformed messages are rejected.
- **No `eval` or dynamic code execution** — message payloads contain data only, never executable code.
- **`sandbox` attribute** — the host can further restrict the iframe using the `sandbox` attribute if needed.
