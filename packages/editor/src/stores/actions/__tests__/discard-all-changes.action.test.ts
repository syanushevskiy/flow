import { beforeEach, describe, expect, it } from "vitest";
import type { FlowData, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { flowState, setFlowData, addNode, resetFlow } from "../../flow.store";
import {
  layoutState,
  captureInitialLayout,
  resetLayoutStore,
  setDirection,
  setNodeSpacing,
} from "../../layout.store";
import { discardAllChanges } from "../discard-all-changes.action";

const seed: FlowData = {
  kind: "layout",
  nodes: [{ id: "a", type: "regular", title: "A", position: { x: 0, y: 0 }, data: { title: "A" } }],
  edges: [],
};

beforeEach(() => {
  resetFlow();
  resetLayoutStore();
});

describe("discardAllChanges", () => {
  it("restores both the flow graph AND the captured layout", () => {
    setFlowData(seed);
    captureInitialLayout(); // pin horizontal/80 as the revert target
    // User edits…
    addNode({
      id: "b",
      type: "regular",
      title: "B",
      position: { x: 200, y: 0 },
      data: {},
    } as FixedLayoutNode);
    // …and changes direction + spacing
    setDirection("vertical");
    setNodeSpacing(200);

    discardAllChanges();

    expect(flowState.nodes).toHaveLength(1);
    expect(flowState.nodes[0].id).toBe("a");
    expect(layoutState.direction).toBe("horizontal");
    expect(layoutState.nodeSpacing).toBe(80);
  });

  it("layout reset uses whatever was captured (not the global default)", () => {
    setFlowData(seed);
    setDirection("vertical");
    setNodeSpacing(160);
    captureInitialLayout(); // pin vertical/160 — that's what users see as "initial"
    setDirection("horizontal");
    setNodeSpacing(80);

    discardAllChanges();

    expect(layoutState.direction).toBe("vertical");
    expect(layoutState.nodeSpacing).toBe(160);
  });
});
