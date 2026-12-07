# com.db.tws.xsight.flow.editor

Flow editor runtime internals — stores, services, providers, and canvas components that run **inside the editor iframe**.

> **Host apps should normally consume [`com.db.tws.xsight.flow.client`](../client), not this package.** `com.db.tws.xsight.flow.editor` is published for reference, for people who want to build a custom iframe runtime, and for the monorepo's own `apps/main` consumer.

## Install

```bash
pnpm add com.db.tws.xsight.flow.editor com.db.tws.xsight.flow.core com.db.tws.xsight.flow.api com.db.tws.xsight.flow.components react react-dom
```

## Usage

```tsx
import { EditorProvider, FlowCanvas, EditorToolbar } from "com.db.tws.xsight.flow.editor";

export function IframeApp() {
  return (
    <EditorProvider>
      <EditorToolbar />
      <FlowCanvas />
    </EditorProvider>
  );
}
```

Selecting a node or edge opens its Properties form right next to it — 50rem (800px) wide, never wider than the canvas, drawn above the canvas controls; editable in edit mode, read-only otherwise. `FlowCanvas` mounts it; there is no separate panel to render.

The canvas's top-right corner holds **Search nodes** (⌘K / Ctrl K) and a **View** button: a menu with every display setting — layout direction, node spacing, edge routing, theme, status-ring style, wave animation and wave size. Its bottom-left corner holds the **navigation bar**: zoom out · zoom level (a menu: zoom in / out, to 100%, to fit, to selection, minimap) · zoom in · fit · minimap toggle. Shortcuts: `+` `−` zoom, `⇧0` 100%, `⇧1` fit, `⇧2` selection, `M` minimap (off by default; opens above the bar).

## What's inside

- **Providers**: `EditorProvider`, `EditorContext`
- **Components**: `EditorToolbar`, `FlowCanvas`, `PropertiesPopover` (the Properties form anchored next to the selected node/edge, movable and resizable — `FlowCanvas` mounts it for you). An edge's form includes the **condition builder** for `data.condition`: one wrapping line of rule chips (field · operator · value) joined by AND / OR pills, nested groups in parentheses, a live plain-English + CEL preview; Save refuses an unfinished rule.
- **Hooks**: `useInternalFlow`, `useEditor`, `useHistory`, `useEditMode`, `useEditorToolbar`, `usePropertiesPopover`
- **Stores** (Valtio): `flowState`, `editorState`, `historyState` + associated action functions
- **Composite actions**: `deleteNodeWithHistory`, `syncFromIframe`, `startEditMode`, `cancelEditMode`, `saveEditMode`
- **Services**: `MessageReceiverService`, `flowMessageSchema` (Zod), `ConsoleAuditService`

## Documentation

- [`doc/microfrontend-architecture.md`](../../doc/microfrontend-architecture.md) — iframe isolation, message protocol
- [`doc/cross-iframe-architecture.md`](../../doc/cross-iframe-architecture.md) — detailed messaging sequence diagrams
- [`doc/guidelines.md`](../../doc/guidelines.md) — Valtio store conventions

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).
