import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider, type NodeProps } from "@xyflow/react";
import {
  InitiationNode,
  EndingNode,
  RegularNode,
  RunningNode,
  FailedNode,
  SuccessNode,
  SuccessInsetNode,
  RunningInsetNode,
  FailedInsetNode,
  nodeTypes,
} from "../index";
import { NodeActionContext } from "../node-action-context";

const baseProps = {
  id: "n1",
  type: "regular",
  selected: false,
  data: {
    title: "Node",
    subTitle: "sub",
    ringWaveOffset: 0.1,
    ringWaveSegment: 0.25,
    ringWaveCycle: 2,
  },
  dragging: false,
  isConnectable: true,
  xPos: 0,
  yPos: 0,
  zIndex: 0,
  positionAbsoluteX: 0,
  positionAbsoluteY: 0,
} as unknown as NodeProps;

function renderNode(Component: React.ComponentType<NodeProps>, props = baseProps) {
  return render(
    <ReactFlowProvider>
      <NodeActionContext.Provider value={{}}>
        <Component {...props} />
      </NodeActionContext.Provider>
    </ReactFlowProvider>,
  );
}

describe("concrete node components", () => {
  it("renders InitiationNode with its default subtitle", () => {
    const { getByText } = renderNode(InitiationNode, {
      ...baseProps,
      data: { title: "Start" },
    } as NodeProps);
    expect(getByText("Start")).toBeInTheDocument();
    expect(getByText("initiation")).toBeInTheDocument();
  });

  it("renders EndingNode", () => {
    const { getByText } = renderNode(EndingNode, {
      ...baseProps,
      data: { title: "End" },
    } as NodeProps);
    expect(getByText("End")).toBeInTheDocument();
    expect(getByText("ending")).toBeInTheDocument();
  });

  it("renders RegularNode with title + subTitle", () => {
    const { getByText } = renderNode(RegularNode);
    expect(getByText("Node")).toBeInTheDocument();
    expect(getByText("sub")).toBeInTheDocument();
  });

  it("falls back to `type` when subTitle is missing on RegularNode", () => {
    const { getByText } = renderNode(RegularNode, {
      ...baseProps,
      data: { title: "Only title", type: "widget" },
    } as NodeProps);
    expect(getByText("widget")).toBeInTheDocument();
  });

  it("falls back to the factory default subtitle when both subTitle and type are missing", () => {
    const { getByText } = renderNode(RegularNode, {
      ...baseProps,
      data: { title: "Only title" },
    } as NodeProps);
    expect(getByText("regular")).toBeInTheDocument();
  });

  it.each([
    ["RunningNode", RunningNode],
    ["FailedNode", FailedNode],
    ["SuccessNode", SuccessNode],
    ["SuccessInsetNode", SuccessInsetNode],
    ["RunningInsetNode", RunningInsetNode],
    ["FailedInsetNode", FailedInsetNode],
  ] as const)("renders %s without error", (_name, Component) => {
    const { container } = renderNode(Component);
    expect(container.firstChild).toBeTruthy();
  });

  it("exposes the expected node type keys", () => {
    expect(Object.keys(nodeTypes).sort()).toEqual(
      [
        "initiation",
        "ending",
        "regular",
        "running",
        "failed",
        "success",
        "success-inset",
        "running-inset",
        "failed-inset",
        "subflow",
      ].sort(),
    );
  });
});
