# Flow — Documentation

## Table of Contents

| Document                                                      | Description                                                                                                                                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Architecture](./architecture.md)                             | System architecture, package descriptions, dependency graph, data flow, theming, and build tooling                                                                       |
| [Microfrontend Architecture](./microfrontend-architecture.md) | Confluence-ready deep-dive: microfrontend principle, iframe isolation, communication protocol, deployment model, security, and integration guide — with Mermaid diagrams |
| [Cross-Iframe Architecture](./cross-iframe-architecture.md)   | Detailed iframe messaging diagrams, UML sequence flows, provider nesting, message lifecycle, and security                                                                |
| [Guidelines](./guidelines.md)                                 | Component patterns (shadcn/ui + cva), props definition, shared Tailwind styles, valtio state management, and hooks                                                       |
| [Accessibility](./accessibility.md)                           | WCAG 2.2 AA compliance, keyboard navigation, focus management, ARIA patterns, color contrast, and screen reader support                                                  |
| [Testing](./testing.md)                                       | Test file conventions, valtio store testing, hook testing, component testing, accessibility testing, E2E, and coverage requirements                                      |
| [Security](./security.md)                                     | Enterprise banking security standards, input sanitization, CSP, audit logging, secrets management, dependency governance, and error handling                             |

---

## Project Structure Quick Reference

```
flow/
├── apps/
│   └── main/                  # Iframe editor app (React + Vite)
├── packages/
│   ├── api/                   # Types and interfaces only — the contract between host and iframe
│   ├── client/                # Host-side library — FlowProvider, FlowEditor, useFlow()
│   ├── core/                  # Domain models, types, pure transformation functions
│   ├── components/            # Shared UI component library (shadcn/ui + Tailwind)
│   ├── editor/                # Editor internals — stores, services, providers, UI components
│   ├── flow-data-examples/       # Hardcoded FlowData examples for testing and playground
│   └── playground/            # 3rd-party host app simulator
├── doc/                       # This documentation folder
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
└── tailwind.config.ts
```

## Naming Conventions Quick Reference

| Entity         | Convention                       | Example                                                            |
| -------------- | -------------------------------- | ------------------------------------------------------------------ |
| Package        | `com.db.tws.xsight.flow.<name>`  | `com.db.tws.xsight.flow.core`, `com.db.tws.xsight.flow.components` |
| Component file | `kebab-case.tsx`                 | `flow-node-card.tsx`                                               |
| Component name | `PascalCase`                     | `FlowNodeCard`                                                     |
| Hook file      | `use-<name>.ts`                  | `use-flow-canvas.ts`                                               |
| Hook name      | `camelCase` with `use` prefix    | `useFlowCanvas`                                                    |
| Store file     | `<domain>.store.ts`              | `flow.store.ts`                                                    |
| Action file    | `<verb>-<noun>.action.ts`        | `delete-node.action.ts`                                            |
| Service file   | `<name>.service.ts`              | `message-receiver.service.ts`                                      |
| Test file      | `<source>.test.ts(x)`            | `flow.store.test.ts`                                               |
| Type file      | `<domain>.types.ts`              | `flow.types.ts`                                                    |
| Style file     | `<domain>.ts` (in `lib/styles/`) | `surfaces.ts`                                                      |
| Constant file  | `<domain>.constants.ts`          | `editor.constants.ts`                                              |
| Utility file   | `<domain>.utils.ts`              | `node.utils.ts`                                                    |

## File Placement Rules

```
packages/<package>/
├── src/
│   ├── components/           # React components (.tsx)
│   │   ├── <component>/
│   │   │   ├── <component>.tsx
│   │   │   ├── <component>.test.tsx
│   │   │   └── hooks/
│   │   │       └── use-<name>.ts
│   │   └── index.ts          # barrel export
│   ├── hooks/                # shared/global hooks
│   │   └── use-<name>.ts
│   ├── stores/               # valtio stores (packages/editor only)
│   │   ├── <domain>.store.ts
│   │   ├── actions/
│   │   │   └── <verb>-<noun>.action.ts
│   │   └── index.ts
│   ├── services/             # framework-agnostic services
│   │   └── <name>.service.ts
│   ├── lib/                  # utilities, constants, styles
│   │   ├── styles/           # cva variant definitions (packages/components)
│   │   ├── utils/
│   │   └── constants/
│   ├── types/                # TypeScript interfaces and type definitions
│   │   └── <domain>.types.ts
│   └── index.ts              # package barrel export
├── package.json
└── tsconfig.json
```
