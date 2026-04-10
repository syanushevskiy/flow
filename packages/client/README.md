# com.db.tws.xsight.flow.client

Host-side React SDK for embedding the Flow editor iframe. Provides the `FlowProvider` context, the `FlowEditor` component, and a `useFlow()` hook.

## Install

```bash
pnpm add com.db.tws.xsight.flow.client com.db.tws.xsight.flow.api react react-dom
```

## Usage

```tsx
import { FlowProvider, FlowEditor, useFlow } from "com.db.tws.xsight.flow.client";

function EditorPage() {
  return (
    <FlowProvider>
      <FlowEditor iframeSrc="https://your-cdn/flow-editor/index.html" />
      <Toolbar />
    </FlowProvider>
  );
}

function Toolbar() {
  const flow = useFlow();

  return (
    <button onClick={() => flow.save()} type="button">
      Save
    </button>
  );
}
```

## What's inside

- **`FlowProvider`** — React context provider that wires up the iframe message bus
- **`FlowEditor`** — the `<iframe>` component itself, placed where you want the editor to render
- **`useFlow()`** — hook returning the imperative flow API (save, load, undo/redo, etc.)
- **`FlowContext`** — lower-level context if you need direct access

## Related packages

- `com.db.tws.xsight.flow.api` — peer types for messages and events (install alongside)
- `com.db.tws.xsight.flow.editor` — the iframe runtime (published for reference)

## Documentation

See [`doc/microfrontend-architecture.md`](../../doc/microfrontend-architecture.md) for the full host/iframe architecture.

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).
