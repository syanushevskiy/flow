# Flow

> A React Flow–based visual editor for building, visualizing, and running node graphs — delivered as a component library plus an iframe-isolated editor runtime.

![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-10-f69220?logo=pnpm&logoColor=white)
![Vitest](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)

Flow provides the building blocks for embeddable flow editors: typed domain models, composable React Flow nodes and edges, a host-side SDK for iframe-isolated embedding, and a reference editor runtime.

---

## Packages

| Package                                | Purpose                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------- |
| `com.db.tws.xsight.flow.core`          | Domain models, types, pure transformation functions                        |
| `com.db.tws.xsight.flow.api`           | Type contracts between host app and editor iframe                          |
| `com.db.tws.xsight.flow.client`        | Host-side SDK — `FlowProvider`, `FlowEditor`, `useFlow()`                  |
| `com.db.tws.xsight.flow.client-core`   | Framework-agnostic host SDK — `createFlowEditor()`; Angular 11 and later   |
| `com.db.tws.xsight.flow.components`    | Shared UI component library (React Flow nodes/edges, shadcn/ui primitives) |
| `com.db.tws.xsight.flow.editor`        | Editor internals — stores, services, providers (published for reference)   |
| `com.db.tws.xsight.flow.data-examples` | Example `FlowData` fixtures for testing and playgrounds                    |

> `@your-scope` is a placeholder — replace with your real npm scope before publishing.

## Architecture at a glance

```
     host app                              iframe
┌──────────────────┐  postMessage  ┌────────────────────┐
│  com.db.tws.xsight.flow.    │◄─────────────►│  com.db.tws.xsight.flow.main  │
│     client       │               │     (editor app)   │
└────────┬─────────┘               └──────────┬─────────┘
         │                                    │
         └──────────────┬────────────────┬────┘
                        ▼                ▼
               ┌────────────────┐  ┌──────────────────────┐
               │ com.db.tws.xsight.flow.   │  │  com.db.tws.xsight.flow.editor  │
               │      api       │  └──────────┬───────────┘
               └────────┬───────┘             │
                        └─────────┬───────────┘
                                  ▼
                    ┌──────────────────────┐
                    │   com.db.tws.xsight.flow.core   │◄── pure domain, no React
                    └──────────────────────┘

       ┌──────────────────────────────────────┐
       │      com.db.tws.xsight.flow.components          │  standalone UI library,
       │  React Flow nodes, edges, primitives │  consumable without the
       └──────────────────────────────────────┘  iframe runtime
```

See [`doc/architecture.md`](./doc/architecture.md) and [`doc/microfrontend-architecture.md`](./doc/microfrontend-architecture.md) for the full picture.

---

## Quick start — use the component library

Install the components package and import the stylesheet once at your app root:

```bash
pnpm add com.db.tws.xsight.flow.components @xyflow/react react react-dom
```

```tsx
import "com.db.tws.xsight.flow.components/globals.css";
import { ReactFlow } from "@xyflow/react";
import { nodeTypes, edgeTypes } from "com.db.tws.xsight.flow.components";

export function MyFlow() {
  return (
    <div style={{ height: 480 }}>
      <ReactFlow
        nodes={[
          { id: "1", type: "initiation", position: { x: 0, y: 0 }, data: { label: "Start" } },
        ]}
        edges={[]}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
      />
    </div>
  );
}
```

## Quick start — embed the editor iframe

```bash
pnpm add com.db.tws.xsight.flow.client com.db.tws.xsight.flow.api
```

```tsx
import { FlowProvider, FlowEditor } from "com.db.tws.xsight.flow.client";

export function App() {
  return (
    <FlowProvider>
      <FlowEditor iframeSrc="https://your-cdn/flow-editor/index.html" />
    </FlowProvider>
  );
}
```

---

## Documentation

Full documentation lives in [`doc/`](./doc/README.md):

| Document                                                          | Description                                                                                    |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Architecture](./doc/architecture.md)                             | System architecture, package descriptions, dependency graph, data flow, theming, build tooling |
| [Microfrontend Architecture](./doc/microfrontend-architecture.md) | Iframe isolation principle, communication protocol, deployment model, security                 |
| [Cross-Iframe Architecture](./doc/cross-iframe-architecture.md)   | Messaging diagrams, UML sequence flows, provider nesting                                       |
| [Guidelines](./doc/guidelines.md)                                 | Component patterns (shadcn/ui + cva), shared Tailwind styles, valtio state, hooks              |
| [Accessibility](./doc/accessibility.md)                           | WCAG 2.2 AA compliance, keyboard navigation, focus management, ARIA patterns                   |
| [Testing](./doc/testing.md)                                       | Test conventions, valtio store/hook/component testing, E2E, coverage requirements              |
| [Security](./doc/security.md)                                     | Input sanitization, CSP, audit logging, secrets management, dependency governance              |

---

## Development

Clone and install:

```bash
cd flow
pnpm install
```

Common commands:

```bash
pnpm dev                 # run main iframe app + playground in parallel
pnpm dev:main            # run just the iframe editor app
pnpm dev:playground      # run just the host playground
pnpm test                # run unit tests (Vitest)
pnpm test:watch          # watch-mode unit tests
pnpm typecheck           # TypeScript strict check across all packages
pnpm lint                # ESLint
pnpm format              # Prettier
pnpm storybook           # component Storybook (packages/components)
pnpm test:e2e            # Playwright + playwright-bdd E2E
pnpm build               # build every package with tsup
```

### Release quality checks

```bash
pnpm publint             # validate every publishable package.json
pnpm attw                # validate every package's type exports
```

### Cutting a release (manual, local)

```bash
pnpm changeset           # describe your change (picks packages, bump type, summary)
pnpm version             # consume changesets → bump versions + write per-package CHANGELOGs
pnpm release             # build + npm publish changed packages
```

Releases use [Changesets](https://github.com/changesets/changesets) — each contributor adds a changeset file in their PR, maintainers version and publish locally.

---

## Contributing

Pull requests are welcome. Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for branch conventions, commit style, test requirements, and changeset instructions.

This project follows the [Contributor Covenant Code of Conduct](./CODE_OF_CONDUCT.md).
