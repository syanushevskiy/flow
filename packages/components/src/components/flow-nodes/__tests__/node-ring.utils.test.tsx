import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider, type NodeProps } from "@xyflow/react";
import type { NodeExecution, RingType } from "com.db.tws.xsight.flow.api";
import { nodeTypes } from "../index";
import { NodeActionContext } from "../node-action-context";
import { executionRingStatus, resolveNodeHandleOffset, resolveNodeRing } from "../node-ring.utils";
import { RING_GAP } from "../ring-geometry.utils";

describe("executionRingStatus", () => {
  it("is null for a node the run has not touched", () => {
    expect(executionRingStatus(undefined)).toBeNull();
    expect(executionRingStatus({})).toBeNull();
  });

  it("takes the focused context's single status", () => {
    expect(executionRingStatus({ status: "running" })).toBe("running");
  });

  it("lets the focused status outrank the aggregate counts", () => {
    expect(
      executionRingStatus({ status: "success", counts: [{ status: "failed", count: 3 }] }),
    ).toBe("success");
  });

  it("falls back to worst-of the counts: failed, then running, then success", () => {
    const counts = [
      { status: "success", count: 5 },
      { status: "running", count: 1 },
    ];
    expect(executionRingStatus({ counts })).toBe("running");
    expect(executionRingStatus({ counts: [...counts, { status: "failed", count: 1 }] })).toBe(
      "failed",
    );
  });

  it("is null when nothing in the slice is a ring status", () => {
    expect(executionRingStatus({ status: "skipped" })).toBeNull();
    expect(executionRingStatus({ counts: [{ status: "on-hold", count: 2 }] })).toBeNull();
  });
});

describe("resolveNodeRing", () => {
  it.each([
    ["success", "success"],
    ["running", "running"],
    ["failed", "failed"],
    ["success-inset", "success"],
    ["running-inset", "running"],
    ["failed-inset", "failed"],
  ] as const)("gives a `%s` node its own %s ring", (type, status) => {
    expect(resolveNodeRing({ node: { type } })?.status).toBe(status);
  });

  it("draws an authored ring in the global ring style, outer by default", () => {
    expect(resolveNodeRing({ node: { type: "success" } })?.type).toBe("outer");
    expect(resolveNodeRing({ node: { type: "success" }, globalRingType: "inset" })?.type).toBe(
      "inset",
    );
    expect(resolveNodeRing({ node: { type: "success" }, globalRingType: "outer" })?.type).toBe(
      "outer",
    );
  });

  it("ignores the `status` field of a status node type — the type decides", () => {
    expect(resolveNodeRing({ node: { type: "success", status: "running" } })?.status).toBe(
      "success",
    );
  });

  it("gives a plain node no ring, whatever its `status` says", () => {
    expect(resolveNodeRing({ node: { type: "regular", status: "running" } })).toBeNull();
    expect(resolveNodeRing({ node: { type: "initiation" } })).toBeNull();
  });

  it("gives a node of an unknown type no ring", () => {
    expect(resolveNodeRing({ node: { type: "jdbc-data-pump" } })).toBeNull();
  });

  it("does not mistake a type named like an object method for a ring", () => {
    expect(resolveNodeRing({ node: { type: "constructor" } })).toBeNull();
    expect(resolveNodeRing({ node: { type: "toString" } })).toBeNull();
  });

  it("takes a subflow node's ring from its status", () => {
    expect(resolveNodeRing({ node: { type: "subflow", status: "running" } })).toEqual({
      status: "running",
      type: "outer",
    });
    expect(resolveNodeRing({ node: { type: "subflow", status: "queued" } })).toBeNull();
    expect(resolveNodeRing({ node: { type: "subflow" } })).toBeNull();
  });

  it("gives a plain node the ring the execution overlay marks it with, always inset", () => {
    const execution = { status: "running" };
    expect(resolveNodeRing({ node: { type: "regular" }, execution })).toEqual({
      status: "running",
      type: "inset",
    });
    // The overlay must never change layout, so the global style does not apply.
    expect(
      resolveNodeRing({ node: { type: "regular" }, execution, globalRingType: "outer" }),
    ).toEqual({ status: "running", type: "inset" });
  });

  it("keeps a status node's own ring when the overlay says otherwise", () => {
    expect(resolveNodeRing({ node: { type: "success" }, execution: { status: "failed" } })).toEqual(
      { status: "success", type: "outer" },
    );
  });

  it("gives a plain node no ring from an overlay slice without a ring status", () => {
    expect(resolveNodeRing({ node: { type: "regular" }, execution: { status: "skipped" } })).toBe(
      null,
    );
  });
});

describe("resolveNodeHandleOffset", () => {
  it("pushes a handle out to an outer ring, and leaves it on the border otherwise", () => {
    expect(resolveNodeHandleOffset("success")).toBe(RING_GAP);
    expect(resolveNodeHandleOffset("success", "outer")).toBe(RING_GAP);
    expect(resolveNodeHandleOffset("success", "inset")).toBe(0);
    expect(resolveNodeHandleOffset("regular")).toBe(0);
  });
});

/**
 * The wave decides which rings exist with `resolveNodeRing`; the node
 * components decide what to draw on their own. These tests render every
 * registered node type and hold the function to what actually appears —
 * if a node type starts (or stops) drawing a ring, this is what fails.
 */
describe("resolveNodeRing agrees with what the node components render", () => {
  const STATUSES = [undefined, "running", "success", "failed", "queued"];
  const EXECUTIONS: Array<NodeExecution | undefined> = [
    undefined,
    { status: "running" },
    { status: "skipped" },
    { counts: [{ status: "failed", count: 1 }] },
  ];
  const RING_STYLES: Array<RingType | undefined> = [undefined, "inset", "outer"];

  /** The ring a rendered node shows: its status and style, or null for none. */
  function renderedRing(
    type: keyof typeof nodeTypes,
    status: string | undefined,
    execution: NodeExecution | undefined,
    ringType: RingType | undefined,
  ) {
    const Component = nodeTypes[type] as React.ComponentType<NodeProps>;
    const props = {
      id: "n1",
      type,
      selected: false,
      data: { title: "Node", subflowId: "sub", status, execution },
    } as unknown as NodeProps;
    const { container, unmount } = render(
      <ReactFlowProvider>
        <NodeActionContext.Provider value={{ ringType }}>
          <Component {...props} />
        </NodeActionContext.Provider>
      </ReactFlowProvider>,
    );
    const ring = container.querySelector("[data-status-ring]");
    const shown = ring
      ? {
          status: container.querySelector("[data-node-id]")?.getAttribute("data-status"),
          type: ring.getAttribute("data-ring-variant"),
        }
      : null;
    unmount();
    return shown;
  }

  it.each(Object.keys(nodeTypes) as Array<keyof typeof nodeTypes>)(
    "for a `%s` node, across statuses, overlay slices and ring styles",
    (type) => {
      for (const status of STATUSES) {
        for (const execution of EXECUTIONS) {
          for (const ringType of RING_STYLES) {
            const predicted = resolveNodeRing({
              node: { type, status },
              execution,
              globalRingType: ringType ?? null,
            });
            expect(
              renderedRing(type, status, execution, ringType),
              `status=${status} execution=${JSON.stringify(execution)} ringType=${ringType}`,
            ).toEqual(predicted);
          }
        }
      }
    },
  );
});
