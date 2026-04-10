# com.db.tws.xsight.flow.editor

Flow editor runtime internals — stores, services, providers, and canvas components that run **inside the editor iframe**.

> **Host apps should normally consume [`com.db.tws.xsight.flow.client`](../client), not this package.** `com.db.tws.xsight.flow.editor` is published for reference, for people who want to build a custom iframe runtime, and for the monorepo's own `apps/main` consumer.

## Install

```bash
pnpm add com.db.tws.xsight.flow.editor com.db.tws.xsight.flow.core com.db.tws.xsight.flow.api com.db.tws.xsight.flow.components react react-dom
```

## Usage

```tsx
import {
  EditorProvider,
  FlowCanvas,
  EditorToolbar,
  EditorSidebar,
} from "com.db.tws.xsight.flow.editor";

export function IframeApp() {
  return (
    <EditorProvider>
      <EditorToolbar />
      <EditorSidebar />
      <FlowCanvas />
    </EditorProvider>
  );
}
```

## What's inside

- **Providers**: `EditorProvider`, `EditorContext`
- **Components**: `EditorToolbar`, `EditorSidebar`, `FlowCanvas`
- **Hooks**: `useInternalFlow`, `useEditor`, `useHistory`, `useEditMode`, `useEditorToolbar`, `useEditorSidebar`
- **Stores** (Valtio): `flowState`, `editorState`, `historyState` + associated action functions
- **Composite actions**: `deleteNodeWithHistory`, `syncFromIframe`, `startEditMode`, `cancelEditMode`, `saveEditMode`
- **Services**: `MessageReceiverService`, `flowMessageSchema` (Zod), `ConsoleAuditService`

## Documentation

- [`doc/microfrontend-architecture.md`](../../doc/microfrontend-architecture.md) — iframe isolation, message protocol
- [`doc/cross-iframe-architecture.md`](../../doc/cross-iframe-architecture.md) — detailed messaging sequence diagrams
- [`doc/guidelines.md`](../../doc/guidelines.md) — Valtio store conventions

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).
