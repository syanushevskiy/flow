# Contributing to Flow

Thank you for taking the time to contribute! This document describes how to set up the repository, make a change, and get it merged.

---

## Prerequisites

- **Node.js** `>= 20`
- **pnpm** `>= 10` (the repository pins a `packageManager` field)
- **Git** with commit signing optional but appreciated

## Setup

```bash
git clone https://github.com/your-org/flow.git
cd flow
pnpm install
```

`pnpm install` wires up the pnpm workspace and installs dependencies for every package in `packages/*` and `apps/*`.

---

## Repository layout

```
flow/
├── apps/
│   └── main/                       # Iframe editor app (Vite)
├── packages/
│   ├── api/                        # Type contracts between host and iframe
│   ├── client/                     # Host-side SDK — FlowProvider, FlowEditor, useFlow
│   ├── components/                 # UI component library (Storybook + Tailwind)
│   ├── core/                       # Domain models, pure transformation functions
│   ├── editor/                     # Iframe runtime internals (stores, services)
│   ├── flow-data-examples/         # Example FlowData fixtures
│   └── playground/                 # Third-party host simulator
├── doc/                            # Architecture, guidelines, security, testing
├── e2e/                            # Playwright + playwright-bdd features
├── package.json                    # Workspace root
└── pnpm-workspace.yaml
```

See [`doc/README.md`](./doc/README.md) for the exhaustive architecture and conventions guide.

---

## Development workflow

```bash
pnpm dev                 # run main + playground in parallel
pnpm dev:main            # iframe editor only
pnpm dev:playground      # host playground only
pnpm storybook           # component explorer for packages/components
```

While developing, keep these running in separate terminals:

```bash
pnpm test:watch          # Vitest in watch mode
pnpm typecheck           # verify types across all packages
```

---

## Quality gates (run before opening a PR)

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm publint             # only needed when you touched a package.json
pnpm attw                # only needed when you changed exports or types
```

### Husky hooks

- **`pre-commit`** runs `lint-staged` (ESLint `--fix` + Prettier on staged files)
- **`pre-push`** runs `pnpm typecheck && pnpm test`

If a hook blocks you, fix the cause — do not bypass with `--no-verify`.

---

## Writing tests

Unit tests live next to the file they cover: `foo.tsx` + `foo.test.tsx`. Use `@testing-library/react` and `vitest`. Coverage thresholds are enforced at 80% in `vitest.config.ts`. See [`doc/testing.md`](./doc/testing.md) for conventions (valtio stores, hooks, components, accessibility).

E2E tests use Playwright + [playwright-bdd](https://github.com/vitalets/playwright-bdd). Features live in `e2e/features/*.feature`, steps in `e2e/steps/`.

```bash
pnpm test:e2e            # generate spec files + run the suite
```

---

## Commit & PR conventions

- **One logical change per PR.** Keep diffs small.
- **Commit messages**: short imperative subject. Squash merges are fine. Recent history mostly uses sentence-case descriptions (`Add mode-based action buttons…`, `Refactor node/edge factories…`).
- **Link issues** in the PR description (`Closes #123`).
- **Screenshots / recordings** for any user-visible change.

### Every user-facing change needs a changeset

This repository uses [Changesets](https://github.com/changesets/changesets) for versioning and release notes:

```bash
pnpm changeset
```

You will be asked to:

1. Select which packages changed
2. Pick a bump type per package: `patch`, `minor`, or `major`
3. Write a short summary — this becomes the release notes line

Commit the generated `.changeset/*.md` file along with your code. Maintainers will consume the changesets at release time via `pnpm version && pnpm release`.

Changes that do **not** need a changeset:

- Internal docs edits under `doc/`
- CI / tooling / config that does not affect consumers
- Tests, lint fixes, type-only internal refactors

---

## Adding a new package

1. Create `packages/<name>/` with `package.json`, `tsconfig.json`, `tsup.config.ts`, `src/index.ts`
2. Use an existing package as template (e.g. `packages/api` is the simplest)
3. Follow the conventions in [`doc/README.md`](./doc/README.md) for naming and file placement
4. Add an entry to the root `README.md` packages table
5. Add the package to `.changeset/config.json` `ignore` list if it should not publish
6. Run `pnpm install` to wire the workspace

---

## Code style

- **TypeScript strict mode** — `any` is discouraged, prefer narrowing
- **Tailwind utility classes** via `cn()` from `@your-scope/components`
- **shadcn/ui + Radix + cva** patterns for UI primitives — see [`doc/guidelines.md`](./doc/guidelines.md)
- **Valtio** for stores in `packages/editor/src/stores`
- **Zod** for runtime validation at trust boundaries
- **Prettier** auto-formats on save (`.prettierrc`) and on commit via lint-staged

---

## Reporting bugs

Open an issue with:

- A minimal reproduction (ideally a CodeSandbox or a branch)
- The package(s) and version(s) involved
- What you expected vs what happened
- Your environment (Node version, browser, OS)

## Security

Do not open public issues for security vulnerabilities. See [`SECURITY.md`](./SECURITY.md) for the private disclosure process.

---

## Questions?

Open a discussion or ping a maintainer. We are happy to help contributors land their first PR.
