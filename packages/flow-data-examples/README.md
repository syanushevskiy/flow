# com.db.tws.xsight.flow.data-examples

Reference `FlowData` fixtures for testing, playgrounds, and documentation examples. Hand-curated hierarchies covering the common shapes you'll want to exercise in a Flow editor.

## Install

```bash
pnpm add -D com.db.tws.xsight.flow.data-examples
```

## Usage

```ts
import {
  allExamples,
  minimalSingleNode,
  orgChart,
  workflowWithEdges,
  fullRestore,
  runningWorkflow,
  complexWorkflow,
  progressWaveWorkflow,
  type FlowDataExample,
} from "com.db.tws.xsight.flow.data-examples";

// Load a specific fixture
const fixture: FlowDataExample = orgChart;

// Iterate over every bundled example
allExamples.forEach((example) => {
  console.log(example.id, example.name, example.flowData);
});
```

## What's inside

| Example                | Purpose                                   |
| ---------------------- | ----------------------------------------- |
| `minimalSingleNode`    | Smallest valid flow — a single node       |
| `orgChart`             | Classic org-chart hierarchy               |
| `workflowWithEdges`    | Multi-branch workflow with explicit edges |
| `fullRestore`          | Fixture for full-state restore scenarios  |
| `runningWorkflow`      | Workflow with a running/progress status   |
| `complexWorkflow`      | Large, deeply-nested example              |
| `progressWaveWorkflow` | Showcases animated wave edges             |

All exports conform to the `FlowDataExample` type from this package.

## Related packages

- `com.db.tws.xsight.flow.api` — defines the underlying `FlowData` type
- `com.db.tws.xsight.flow.core` — domain models used to build these fixtures

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).
