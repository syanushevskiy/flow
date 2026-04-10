# com.db.tws.xsight.flow.components

Shared UI component library for Flow. React Flow node and edge primitives built with shadcn/ui, Radix, Tailwind CSS, and `class-variance-authority`. Consumable standalone — no iframe runtime required.

## Install

```bash
pnpm add com.db.tws.xsight.flow.components @xyflow/react react react-dom
```

Import the stylesheet once at your app root (uses Tailwind CSS v4):

```ts
import "com.db.tws.xsight.flow.components/globals.css";
```

## Usage

### Drop-in React Flow node and edge types

```tsx
import "com.db.tws.xsight.flow.components/globals.css";
import { ReactFlow } from "@xyflow/react";
import { nodeTypes, edgeTypes } from "com.db.tws.xsight.flow.components";

const initialNodes = [
  { id: "1", type: "initiation", position: { x: 0, y: 0 }, data: { label: "Start" } },
  { id: "2", type: "regular", position: { x: 220, y: 0 }, data: { label: "Process" } },
  { id: "3", type: "success", position: { x: 440, y: 0 }, data: { label: "Done" } },
];

const initialEdges = [
  { id: "e1-2", source: "1", target: "2", type: "animated" },
  { id: "e2-3", source: "2", target: "3", type: "success" },
];

export function MyFlow() {
  return (
    <div style={{ height: 480 }}>
      <ReactFlow
        nodes={initialNodes}
        edges={initialEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
      />
    </div>
  );
}
```

### Compose your own node with the building blocks

```tsx
import { BaseNode, createFlowNode } from "com.db.tws.xsight.flow.components";

const MyNode = createFlowNode({
  variant: "initiation",
  statusLabel: "Ready",
  mode: "edit",
});
```

Lower-level primitives are also exported for full customization:

- `NodePrimitive`, `NodeFold`, `NodeHeader`, `NodeStatusTag`, `NodeActions`
- `StatusRing`, `RING_GAP`
- `BaseNode`, `InitiationNode`, `EndingNode`, `RegularNode`, `RunningNode`, `FailedNode`, `SuccessNode`
- `NodeActionContext`, `useNodeActions`
- Edges: `AnimatedEdge`, `SuccessEdge`, `RunningEdge`, `FailedEdge`

### General UI primitives (shadcn/ui layer)

```tsx
import { Button, Input, Label, Tooltip, ThemeProvider } from "com.db.tws.xsight.flow.components";
```

## Storybook

Every component has a Storybook entry. To browse locally:

```bash
pnpm storybook
```

## Documentation

- [`doc/guidelines.md`](../../doc/guidelines.md) — component patterns, cva styling, shared Tailwind presets
- [`doc/accessibility.md`](../../doc/accessibility.md) — WCAG compliance and keyboard patterns
- [`doc/architecture.md`](../../doc/architecture.md) — how `com.db.tws.xsight.flow.components` fits into the monorepo

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).
