# com.db.tws.xsight.flow.api

Type contracts between the host application and the Flow editor iframe — the shared message protocol. Pure TypeScript types, no runtime code.

## Install

```bash
pnpm add com.db.tws.xsight.flow.api
```

## Usage

```ts
import type {
  FlowData,
  HierarchyFlowData,
  LayoutFlowData,
  FlowMessage,
  FlowEvent,
  IFlowClient,
  IFlowEditorProps,
} from "com.db.tws.xsight.flow.api";

// Authoring — editor derives positions, edges, and viewport
const authored: HierarchyFlowData = {
  kind: "hierarchy",
  nodes: [
    { id: "a", type: "regular", label: "A", data: {} },
    { id: "b", type: "regular", label: "B", data: {} },
  ],
};

// Exact restore — positioned nodes and explicit edges
const saved: LayoutFlowData = {
  kind: "layout",
  nodes: [
    { id: "a", type: "regular", position: { x: 0, y: 0 }, data: { label: "A" } },
    { id: "b", type: "regular", position: { x: 350, y: 0 }, data: { label: "B" } },
  ],
  edges: [{ id: "e1", source: "a", target: "b" }],
  viewport: { x: 0, y: 0, zoom: 1 },
};

// Host → iframe messages
function sendToIframe(message: FlowMessage, target: Window) {
  target.postMessage(message, "*");
}

// iframe → host events
function handleEvent(event: FlowEvent) {
  switch (event.type) {
    case "FLOW_LOADED":
      // ...
      break;
  }
}
```

`FlowData` is a discriminated union — narrow with `data.kind === "hierarchy"` or
`data.kind === "layout"` to access the variant-specific fields.

## What's inside

- **Data types**: `FlowData` (`HierarchyFlowData | LayoutFlowData`), `HistoryEntry`
- **Host → iframe messages**: `FlowMessage`, `FlowMessagePayload`
- **iframe → host events**: `FlowEvent`, `FlowEventType`, `FlowEventPayloadMap`, and every payload variant (`FlowLoadedPayload`, `NodeSelectedPayload`, `NodeMovedPayload`, `ModeChangedPayload`, etc.)
- **Contract interfaces**: `IFlowClient`, `IFlowEditorProps`

## Related packages

- `com.db.tws.xsight.flow.client` — host-side React SDK that produces/consumes these messages
- `com.db.tws.xsight.flow.editor` — iframe-side runtime that produces/consumes these messages

## Documentation

See [`doc/microfrontend-architecture.md`](../../doc/microfrontend-architecture.md) and [`doc/cross-iframe-architecture.md`](../../doc/cross-iframe-architecture.md) for the full message protocol.

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).
