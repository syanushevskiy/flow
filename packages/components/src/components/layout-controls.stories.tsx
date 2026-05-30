import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactFlow, ReactFlowProvider, Background, type Node, type Edge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { DEFAULT_NODE_SPACING, type LayoutDirection } from "com.db.tws.xsight.flow.core";
import { LayoutControls } from "./layout-controls";

const sampleNodes: Node[] = [
  { id: "a", position: { x: 0, y: 0 }, data: { title: "A" } },
  { id: "b", position: { x: 200, y: 0 }, data: { title: "B" } },
  { id: "c", position: { x: 400, y: 0 }, data: { title: "C" } },
];

const sampleEdges: Edge[] = [
  { id: "a-b", source: "a", target: "b" },
  { id: "b-c", source: "b", target: "c" },
];

const meta: Meta = {
  title: "Flow/LayoutControls",
};

export default meta;
type Story = StoryObj;

function CanvasWithControls() {
  const [direction, setDirection] = useState<LayoutDirection>("horizontal");
  const [nodeSpacing, setNodeSpacing] = useState<number>(DEFAULT_NODE_SPACING);
  return (
    <div style={{ width: 800, height: 400 }}>
      <ReactFlowProvider>
        <ReactFlow nodes={sampleNodes} edges={sampleEdges} fitView>
          <Background />
          <LayoutControls
            position="top-left"
            direction={direction}
            onDirectionChange={setDirection}
            nodeSpacing={nodeSpacing}
            onNodeSpacingChange={setNodeSpacing}
          />
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}

export const Interactive: Story = {
  render: () => <CanvasWithControls />,
};
