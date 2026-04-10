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
  FlowMessage,
  FlowEvent,
  IFlowClient,
  IFlowEditorProps,
} from "com.db.tws.xsight.flow.api";

// Host → iframe messages
function sendToIframe(message: FlowMessage, target: Window) {
  target.postMessage(message, "*");
}

// iframe → host events
function handleEvent(event: FlowEvent) {
  switch (event.type) {
    case "flow-loaded":
      // ...
      break;
  }
}
```

## What's inside

- **Data types**: `FlowData`, `HistoryEntry`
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
