# com.db.tws.xsight.flow.core

Domain models, types, and pure transformation functions for Flow. No React, no runtime dependencies — the foundation every other `com.db.tws.xsight.flow.*` package is built on.

## Install

```bash
pnpm add com.db.tws.xsight.flow.core
```

## Usage

```ts
import {
  type FlowNode,
  type FlowEdge,
  type HierarchyNode,
  deriveEdges,
  flattenHierarchy,
  computeAutoFitViewport,
  deriveFlowState,
  FlowValidationError,
} from "com.db.tws.xsight.flow.core";

const hierarchy: HierarchyNode[] = [
  { id: "root", label: "Start", children: [{ id: "child", label: "Step 1" }] },
];

const nodes: FlowNode[] = flattenHierarchy(hierarchy);
const edges: FlowEdge[] = deriveEdges(hierarchy);
```

## What's inside

- **Types**: `FlowNode`, `FlowEdge`, `HierarchyNode`, `Viewport`, `FlowConfig`, `ToolbarConfig`, `DerivedFlowState`
- **Pure transformations**: `flattenHierarchy`, `deriveEdges`, `deriveFlowState`, `computeAutoFitViewport`
- **Errors**: `FlowValidationError`, `FlowTransformationError`

## Documentation

See the [architecture guide](../../doc/architecture.md) for how `com.db.tws.xsight.flow.core` fits into the monorepo.

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).
