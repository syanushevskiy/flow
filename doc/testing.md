# Testing Guidelines

## Tools

| Tool | Purpose |
|------|---------|
| **Vitest** | Unit and integration tests |
| **React Testing Library** | Component rendering and interaction |
| **@testing-library/user-event** | Simulating realistic user interactions |
| **axe-core / vitest-axe** | Automated accessibility testing |
| **Playwright** | End-to-end (E2E) tests |
| **MSW (Mock Service Worker)** | API mocking for integration tests |

---

## File Conventions

### Naming

- Test files use the `.test.ts` or `.test.tsx` extension.
- Co-locate tests next to the source file they test.

```
components/
├── flow-node-card.tsx
├── flow-node-card.test.tsx       # component test
hooks/
├── use-flow-canvas.ts
├── use-flow-canvas.test.ts       # hook test
stores/
├── flow.store.ts
├── flow.store.test.ts            # store test
├── actions/
│   ├── delete-node.action.ts
│   └── delete-node.action.test.ts
services/
├── cross-iframe.service.ts
├── cross-iframe.service.test.ts  # service test
```

### E2E Tests

E2E tests live in a top-level `e2e/` directory:

```
e2e/
├── flow-canvas.spec.ts
├── editor-toolbar.spec.ts
├── iframe-messaging.spec.ts
└── fixtures/
    └── flow-data.json
```

---

## Coverage Requirements

| Metric | Minimum |
|--------|---------|
| Statements | 80% |
| Branches | 80% |
| Functions | 80% |
| Lines | 80% |

- **Stores and actions**: 90% — these contain business logic.
- **Services**: 90% — framework-agnostic, must be thoroughly tested.
- **Hooks**: 80% — test via `renderHook`.
- **Components**: 70% — test behavior and accessibility, not implementation details.

---

## Valtio Store Testing

Stores are plain JavaScript — test them without React.

### GOOD — Testing store actions

```tsx
// stores/flow.store.test.ts
import { snapshot } from "valtio";
import {
  flowState,
  addNode,
  removeNode,
  updateNodePosition,
  selectNodes,
  resetFlow,
} from "./flow.store";
import type { FlowNode } from "@flow/core";

const createNode = (overrides?: Partial<FlowNode>): FlowNode => ({
  id: "node-1",
  type: "action",
  position: { x: 0, y: 0 },
  data: { label: "Test Node" },
  ...overrides,
});

beforeEach(() => {
  resetFlow(); // always start from clean state
});

describe("addNode", () => {
  it("adds a node to the store", () => {
    const node = createNode();
    addNode(node);

    const snap = snapshot(flowState);
    expect(snap.nodes).toHaveLength(1);
    expect(snap.nodes[0].id).toBe("node-1");
  });
});

describe("removeNode", () => {
  it("removes the node and its connected edges", () => {
    addNode(createNode({ id: "a" }));
    addNode(createNode({ id: "b" }));
    flowState.edges = [{ id: "e1", source: "a", target: "b" }];

    removeNode("a");

    const snap = snapshot(flowState);
    expect(snap.nodes).toHaveLength(1);
    expect(snap.nodes[0].id).toBe("b");
    expect(snap.edges).toHaveLength(0);
  });

  it("clears selection when the removed node was selected", () => {
    addNode(createNode({ id: "a" }));
    selectNodes(["a"]);

    removeNode("a");

    const snap = snapshot(flowState);
    expect(snap.selectedNodeIds.has("a")).toBe(false);
  });
});

describe("updateNodePosition", () => {
  it("updates the position of an existing node", () => {
    addNode(createNode({ id: "a", position: { x: 0, y: 0 } }));

    updateNodePosition("a", { x: 100, y: 200 });

    const snap = snapshot(flowState);
    expect(snap.nodes[0].position).toEqual({ x: 100, y: 200 });
  });

  it("does nothing for a non-existent node", () => {
    updateNodePosition("non-existent", { x: 100, y: 200 });

    const snap = snapshot(flowState);
    expect(snap.nodes).toHaveLength(0);
  });
});
```

### GOOD — Testing derived state

```tsx
// stores/flow.store.test.ts
import { snapshot } from "valtio";
import { flowState, flowDerived, addNode, selectNodes } from "./flow.store";

describe("flowDerived", () => {
  it("computes selectedNodes from selectedNodeIds", () => {
    addNode(createNode({ id: "a" }));
    addNode(createNode({ id: "b" }));
    selectNodes(["a"]);

    const snap = snapshot(flowDerived);
    expect(snap.selectedNodes).toHaveLength(1);
    expect(snap.selectedNodes[0].id).toBe("a");
  });

  it("computes nodeCount", () => {
    addNode(createNode({ id: "a" }));
    addNode(createNode({ id: "b" }));

    const snap = snapshot(flowDerived);
    expect(snap.nodeCount).toBe(2);
  });
});
```

### GOOD — Testing subscriptions

```tsx
import { subscribe } from "valtio";
import { flowState, addNode } from "./flow.store";

it("triggers subscriber on state change", async () => {
  const callback = vi.fn();
  const unsubscribe = subscribe(flowState, callback);

  addNode(createNode());

  // valtio batches sync mutations — flush with await
  await Promise.resolve();

  expect(callback).toHaveBeenCalled();
  unsubscribe();
});
```

### BAD — Store testing anti-patterns

```tsx
// BAD: reading proxy directly instead of snapshot
it("should add a node", () => {
  addNode(createNode());
  expect(flowState.nodes.length).toBe(1); // ❌ works but reads proxy, not snapshot
});

// BAD: not resetting state between tests
describe("flow", () => {
  it("test 1", () => {
    addNode(createNode({ id: "a" }));
    // ❌ state leaks into test 2
  });
  it("test 2", () => {
    expect(snapshot(flowState).nodes).toHaveLength(0); // ❌ fails — "a" is still there
  });
});

// BAD: testing internal implementation instead of behavior
it("should use splice to remove", () => {
  const spy = vi.spyOn(Array.prototype, "splice"); // ❌ testing implementation
  removeNode("a");
  expect(spy).toHaveBeenCalled();
});
```

---

## Hook Testing

Use `renderHook` from `@testing-library/react` with a wrapper that provides valtio state.

### GOOD — Testing a hook that reads valtio

```tsx
// hooks/use-node-label.test.ts
import { renderHook, act } from "@testing-library/react";
import { useNodeLabel } from "./use-node-label";
import { flowState, addNode, resetFlow } from "@flow/client/stores";

beforeEach(() => {
  resetFlow();
});

it("returns the label of the given node", () => {
  addNode({ id: "a", type: "action", position: { x: 0, y: 0 }, data: { label: "My Node" } });

  const { result } = renderHook(() => useNodeLabel("a"));

  expect(result.current.label).toBe("My Node");
});

it("returns empty string when node does not exist", () => {
  const { result } = renderHook(() => useNodeLabel("non-existent"));

  expect(result.current.label).toBe("");
});

it("updates the label via setLabel", () => {
  addNode({ id: "a", type: "action", position: { x: 0, y: 0 }, data: { label: "Old" } });

  const { result } = renderHook(() => useNodeLabel("a"));

  act(() => {
    result.current.setLabel("New Label");
  });

  expect(result.current.label).toBe("New Label");
});
```

### GOOD — Testing a hook that requires Context (iframe provider)

```tsx
// hooks/use-cross-iframe.test.ts
import { renderHook } from "@testing-library/react";
import { CrossIframeProvider } from "../providers/cross-iframe.provider";
import { useCrossIframe } from "./use-cross-iframe";

function createWrapper() {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <CrossIframeProvider allowedOrigins={["https://test.example.com"]}>
        {children}
      </CrossIframeProvider>
    );
  };
}

it("returns send function", () => {
  const { result } = renderHook(() => useCrossIframe(), {
    wrapper: createWrapper(),
  });

  expect(result.current.send).toBeInstanceOf(Function);
});
```

---

## Component Testing

Test **behavior and accessibility**, not implementation. Use `@testing-library/react` — query by role, label, and text, not by test IDs or class names.

### GOOD — Component test

```tsx
// components/editor-toolbar.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EditorToolbar } from "./editor-toolbar";
import { editorState, resetEditor } from "@flow/client/stores";

beforeEach(() => {
  resetEditor();
});

it("renders toolbar with all buttons", () => {
  render(<EditorToolbar />);

  expect(screen.getByRole("toolbar")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /select/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /pan/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /undo/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /redo/i })).toBeInTheDocument();
});

it("switches mode when toolbar button is clicked", async () => {
  const user = userEvent.setup();
  render(<EditorToolbar />);

  await user.click(screen.getByRole("button", { name: /pan/i }));

  expect(editorState.mode).toBe("pan");
});

it("disables undo button when there is no history", () => {
  render(<EditorToolbar />);

  expect(screen.getByRole("button", { name: /undo/i })).toBeDisabled();
});
```

### GOOD — Testing keyboard interaction

```tsx
it("supports keyboard navigation in toolbar", async () => {
  const user = userEvent.setup();
  render(<EditorToolbar />);

  // Tab into toolbar
  await user.tab();
  expect(screen.getByRole("button", { name: /select/i })).toHaveFocus();

  // Arrow to next button
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("button", { name: /pan/i })).toHaveFocus();
});
```

### BAD — Component testing anti-patterns

```tsx
// BAD: querying by class name or test ID instead of role
const button = container.querySelector(".toolbar-btn-delete"); // ❌
const panel = screen.getByTestId("sidebar-panel"); // ❌ prefer role/label

// BAD: testing implementation details
expect(component.state.isOpen).toBe(true); // ❌
expect(wrapper.find("InternalComponent").props().value).toBe(42); // ❌

// BAD: snapshot testing as a substitute for behavior tests
it("renders correctly", () => {
  const { container } = render(<EditorToolbar />);
  expect(container).toMatchSnapshot(); // ❌ brittle, low-value
});
```

---

## Accessibility Testing

### Automated — axe-core in every component test

```tsx
// Install: vitest-axe (or jest-axe)
import { axe, toHaveNoViolations } from "vitest-axe";

expect.extend(toHaveNoViolations);

it("has no accessibility violations", async () => {
  const { container } = render(<EditorToolbar />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

**Every component test file must include at least one `axe` test.** This is a hard requirement.

### Automated — Playwright accessibility audit (E2E)

```tsx
// e2e/accessibility.spec.ts
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("flow editor has no accessibility violations", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
```

### Manual — Required for every feature PR

- [ ] Navigate all interactions with keyboard only
- [ ] Test with VoiceOver (macOS) — verify announcements make sense
- [ ] Verify at 200% browser zoom
- [ ] Verify with high contrast mode

---

## Service Testing (Framework-Agnostic)

Services like `CrossIframeService` are tested without React:

```tsx
// services/cross-iframe.service.test.ts
import { CrossIframeService } from "./cross-iframe.service";

it("validates origin before processing message", () => {
  const service = new CrossIframeService({ allowedOrigins: ["https://allowed.com"] });
  const callback = vi.fn();
  service.subscribe(callback);

  // Simulate postMessage from allowed origin
  const event = new MessageEvent("message", {
    data: { type: "INIT_FLOW", payload: { nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } } },
    origin: "https://allowed.com",
  });
  window.dispatchEvent(event);

  expect(callback).toHaveBeenCalledTimes(1);
});

it("rejects messages from disallowed origins", () => {
  const service = new CrossIframeService({ allowedOrigins: ["https://allowed.com"] });
  const callback = vi.fn();
  service.subscribe(callback);

  const event = new MessageEvent("message", {
    data: { type: "INIT_FLOW", payload: {} },
    origin: "https://evil.com",
  });
  window.dispatchEvent(event);

  expect(callback).not.toHaveBeenCalled();
});

it("rejects malformed payloads", () => {
  const service = new CrossIframeService({ allowedOrigins: ["https://allowed.com"] });
  const callback = vi.fn();
  service.subscribe(callback);

  const event = new MessageEvent("message", {
    data: { type: "UNKNOWN_TYPE", payload: "not an object" },
    origin: "https://allowed.com",
  });
  window.dispatchEvent(event);

  expect(callback).not.toHaveBeenCalled();
});

it("cleans up listener on destroy", () => {
  const service = new CrossIframeService({ allowedOrigins: ["https://allowed.com"] });
  const spy = vi.spyOn(window, "removeEventListener");

  service.destroy();

  expect(spy).toHaveBeenCalledWith("message", expect.any(Function));
});
```

---

## E2E Testing (Playwright)

### Conventions

- E2E tests cover full user journeys, not individual components.
- Use `page.getByRole()`, `page.getByLabel()`, `page.getByText()` — same accessible query philosophy as RTL.
- Test against a running dev server or a Playwright-managed preview build.

### Example — Flow editor E2E

```tsx
// e2e/flow-canvas.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Flow Canvas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders initial nodes from iframe message", async ({ page }) => {
    // Simulate host sending INIT_FLOW via postMessage
    await page.evaluate(() => {
      window.postMessage(
        {
          type: "INIT_FLOW",
          payload: {
            nodes: [{ id: "1", type: "action", position: { x: 100, y: 100 }, data: { label: "Start" } }],
            edges: [],
            viewport: { x: 0, y: 0, zoom: 1 },
          },
        },
        "*"
      );
    });

    await expect(page.getByText("Start")).toBeVisible();
  });

  test("selects a node via keyboard", async ({ page }) => {
    // ... setup nodes
    await page.keyboard.press("Tab"); // focus canvas
    await page.keyboard.press("Tab"); // focus first node
    await page.keyboard.press("Space"); // select
    // Assert selection visual or state
  });
});
```

---

## Test Data and Fixtures

### Factory Functions over Raw Fixtures

```tsx
// test-utils/factories.ts
import type { FlowNode, FlowEdge } from "@flow/core";

let nodeIdCounter = 0;

export function createFlowNode(overrides?: Partial<FlowNode>): FlowNode {
  nodeIdCounter++;
  return {
    id: `node-${nodeIdCounter}`,
    type: "action",
    position: { x: 0, y: 0 },
    data: { label: `Node ${nodeIdCounter}` },
    ...overrides,
  };
}

export function createFlowEdge(
  source: string,
  target: string,
  overrides?: Partial<FlowEdge>
): FlowEdge {
  return {
    id: `edge-${source}-${target}`,
    source,
    target,
    ...overrides,
  };
}
```

Use factories in all tests for consistency. Avoid duplicating inline test data.

---

## Rules Summary

| Rule | Description |
|------|-------------|
| **Co-locate tests** | Test files live next to source files, same name + `.test.ts(x)` |
| **Reset state in `beforeEach`** | Always call `resetFlow()`, `resetEditor()`, etc. between tests |
| **Query by role/label** | Never query by class name, tag name, or test ID |
| **Every component gets an axe test** | Automated accessibility audit is mandatory |
| **Test behavior, not implementation** | Assert outcomes, not internal state or method calls |
| **Use factory functions** | Generate test data with factories, not inline objects |
| **90% coverage for stores/services** | Business logic must be thoroughly covered |
| **E2E for user journeys** | Full flows tested with Playwright |
| **No snapshot tests** | Snapshots are brittle and low-value — test behavior instead |
