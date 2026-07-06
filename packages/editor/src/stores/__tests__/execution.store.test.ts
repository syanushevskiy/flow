import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExecutionState, FlowDataMessage } from "com.db.tws.xsight.flow.api";
import {
  applyExecutionState,
  clearExecution,
  clearPendingFocus,
  executionState,
  resetExecution,
  setExecutionDocRevision,
  setPendingFocus,
} from "../execution.store";
import { flushExecutionState, syncExecutionState } from "../actions/sync-execution-state.action";
import { syncFromIframe, resetSyncFromIframe } from "../actions/sync-from-iframe.action";
import { flowState, resetFlow } from "../flow.store";
import { renderGateState, setLayoutReady } from "../render-gate.store";
import { resetTool } from "../tool.store";
import { resetUiPrefs } from "../ui-prefs.store";
import { resetLayoutStore } from "../layout.store";

const REVISION = "run-1@7";

const snapshot = (partial: Partial<ExecutionState> = {}): ExecutionState => ({
  revision: REVISION,
  nodes: {
    split: {
      counts: [
        { status: "success", count: 2 },
        { status: "failed", count: 1 },
      ],
      preview: [{ contextId: "p-1", label: "Payment #1", status: "failed" }],
    },
  },
  ...partial,
});

const document = (overrides: Partial<FlowDataMessage["payload"]> = {}): FlowDataMessage => ({
  type: "FLOW_DATA",
  payload: {
    revision: REVISION,
    data: {
      nodes: [
        { id: "split", type: "regular", title: "Split" },
        { id: "settle", type: "regular", title: "Settle" },
      ],
      edges: [{ id: "e1", source: "split", target: "settle" }],
    },
    ...overrides,
  },
});

let warnSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  resetFlow();
  resetTool();
  resetUiPrefs();
  resetLayoutStore();
  resetExecution();
  resetSyncFromIframe();
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  warnSpy.mockRestore();
});

describe("applyExecutionState — revision gate", () => {
  it("drops a standalone snapshot when the document has no revision", () => {
    setExecutionDocRevision(null);
    expect(applyExecutionState(snapshot())).toBe(false);
    expect(executionState.nodes).toEqual({});
    expect(String(warnSpy.mock.calls[0][0])).toContain("no revision");
  });

  it("drops a standalone snapshot whose revision does not echo the document", () => {
    setExecutionDocRevision(REVISION);
    expect(applyExecutionState(snapshot({ revision: "other-run@1" }))).toBe(false);
    expect(executionState.nodes).toEqual({});
    expect(String(warnSpy.mock.calls[0][0])).toContain("does not match");
  });

  it("applies a matching standalone snapshot", () => {
    setExecutionDocRevision(REVISION);
    expect(applyExecutionState(snapshot())).toBe(true);
    expect(executionState.nodes.split.counts).toHaveLength(2);
  });

  it("the FLOW_DATA passenger bypasses the revision gate (atomic binding)", () => {
    setExecutionDocRevision(null);
    expect(applyExecutionState(snapshot(), { fromPassenger: true })).toBe(true);
    expect(executionState.nodes.split).toBeDefined();
  });
});

describe("applyExecutionState — snapshot-replace semantics", () => {
  beforeEach(() => setExecutionDocRevision(REVISION));

  it("a nodeId absent from the next snapshot is cleared, not merged", () => {
    applyExecutionState(snapshot());
    applyExecutionState(snapshot({ nodes: { settle: { status: "running" } } }));
    expect(executionState.nodes.split).toBeUndefined();
    expect(executionState.nodes.settle).toEqual({ status: "running" });
  });

  it("a structurally unchanged node keeps its object identity across ticks", () => {
    applyExecutionState(snapshot());
    const before = executionState.nodes.split;
    applyExecutionState(
      snapshot({
        nodes: {
          ...snapshot().nodes,
          settle: { status: "running" },
        },
      }),
    );
    // Same reference → the canvas render cache holds → O(changed) re-renders.
    expect(executionState.nodes.split).toBe(before);
    expect(executionState.nodes.settle).toEqual({ status: "running" });
  });

  it("an identical snapshot does not reassign the nodes record at all", () => {
    applyExecutionState(snapshot());
    const record = executionState.nodes;
    applyExecutionState(snapshot());
    expect(executionState.nodes).toBe(record);
  });
});

describe("applyExecutionState — focus echo gate (rapid re-focus)", () => {
  beforeEach(() => setExecutionDocRevision(REVISION));

  const focused = (contextId: string): ExecutionState =>
    snapshot({
      nodes: { split: { status: "success" } },
      focus: { contextId, label: contextId, traversedEdgeIds: [] },
    });

  it("drops a focused snapshot answering a superseded selection", () => {
    setPendingFocus("p-2");
    expect(applyExecutionState(focused("p-1"))).toBe(false);
    expect(executionState.focus).toBeNull();
    expect(String(warnSpy.mock.calls[0][0])).toContain("moved on");
  });

  it("applies the focused snapshot matching the pending selection and clears the marker", () => {
    setPendingFocus("p-2");
    expect(applyExecutionState(focused("p-2"))).toBe(true);
    expect(executionState.focus?.contextId).toBe("p-2");
    expect(executionState.pendingFocusContextId).toBeNull();
  });

  it("clearPendingFocus abandons a dangling selection so a later host-initiated focus lands", () => {
    // Selection the host never answered…
    setPendingFocus("p-2");
    // …abandoned via "back to all contexts" (useContextFocus.onBack).
    clearPendingFocus();
    // A host-initiated focus for a different context must not be dropped.
    expect(applyExecutionState(focused("p-3"))).toBe(true);
    expect(executionState.focus?.contextId).toBe("p-3");
  });

  it("aggregate ticks keep flowing while a selection is pending, without clearing it", () => {
    setPendingFocus("p-2");
    expect(applyExecutionState(snapshot())).toBe(true);
    expect(executionState.pendingFocusContextId).toBe("p-2");
    // The late matching answer still lands.
    expect(applyExecutionState(focused("p-2"))).toBe(true);
    expect(executionState.focus?.contextId).toBe("p-2");
  });
});

describe("syncFromIframe — document loads vs the overlay", () => {
  it("FLOW_DATA without a passenger clears the overlay (navigation inherits nothing)", () => {
    syncFromIframe(document());
    applyExecutionState(snapshot());
    expect(executionState.nodes.split).toBeDefined();

    // Subflow navigation: different document, ids may collide — overlay gone.
    syncFromIframe(document({ revision: "subflow@1" }));
    expect(executionState.nodes).toEqual({});
    expect(executionState.focus).toBeNull();
    expect(executionState.docRevision).toBe("subflow@1");
  });

  it("applies the execution passenger atomically with its document", () => {
    syncFromIframe(document({ execution: snapshot() }));
    expect(executionState.nodes.split?.counts).toHaveLength(2);
  });

  it("passenger rows for unknown nodes are sanitized out", () => {
    syncFromIframe(
      document({
        execution: snapshot({
          nodes: { ...snapshot().nodes, ghost: { status: "running" } },
        }),
      }),
    );
    expect(executionState.nodes.ghost).toBeUndefined();
    expect(executionState.nodes.split).toBeDefined();
  });

  it("warns when consecutive FLOW_DATA differ only in `execution` (passenger abuse)", () => {
    syncFromIframe(document({ execution: snapshot() }));
    warnSpy.mockClear();
    syncFromIframe(
      document({
        execution: snapshot({ nodes: { split: { status: "running" } } }),
      }),
    );
    expect(
      warnSpy.mock.calls.some((call) => String(call[0]).includes("Send EXECUTION_STATE")),
    ).toBe(true);
  });

  it("a snapshot for the PREVIOUS document is dropped after navigation (id-echo)", () => {
    syncFromIframe(document());
    // Navigate to a new document that reuses the node id "split".
    syncFromIframe(document({ revision: "subflow@1" }));
    // Stale tick from the old run arrives late.
    expect(applyExecutionState(snapshot())).toBe(false);
    expect(executionState.nodes).toEqual({});
  });
});

describe("standalone tick pipeline — coalescing and the no-blink guarantee", () => {
  it("applies the latest snapshot through sanitize (unknown ids dropped)", () => {
    syncFromIframe(document());
    syncExecutionState(snapshot({ nodes: { ghost: { status: "running" } } }));
    // Latest wins: this snapshot replaces the one above before any frame fires.
    syncExecutionState(snapshot());
    flushExecutionState();
    expect(executionState.nodes.ghost).toBeUndefined();
    expect(executionState.nodes.split?.preview).toHaveLength(1);
  });

  it("an execution tick never touches layout: gate stays open, node objects identical", () => {
    syncFromIframe(document());
    // Simulate the ELK pass committing positions after the load.
    setLayoutReady(true);

    const nodesArrayBefore = flowState.nodes;
    const nodeBefore = flowState.nodes[0];
    const positionBefore = flowState.nodes[0].position;

    syncExecutionState(snapshot());
    flushExecutionState();

    // The render gate never flipped — no hide/re-layout/blink.
    expect(renderGateState.layoutReady).toBe(true);
    // Reference equality (`toBe`, not `toEqual`): relayout allocates new
    // objects, so identical references prove ELK never ran.
    expect(flowState.nodes).toBe(nodesArrayBefore);
    expect(flowState.nodes[0]).toBe(nodeBefore);
    expect(flowState.nodes[0].position).toBe(positionBefore);
  });

  it("clearExecution empties overlay state but keeps the document revision", () => {
    syncFromIframe(document());
    applyExecutionState(snapshot());
    setPendingFocus("p-9");
    clearExecution();
    expect(executionState.nodes).toEqual({});
    expect(executionState.focus).toBeNull();
    expect(executionState.pendingFocusContextId).toBeNull();
    expect(executionState.docRevision).toBe(REVISION);
  });
});
