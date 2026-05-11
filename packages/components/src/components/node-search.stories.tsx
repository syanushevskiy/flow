import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactFlow, ReactFlowProvider, Background, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { NodeSearch, NodeSearchDialog } from "./node-search";

const sampleNodes: Node[] = [
  { id: "n1", position: { x: 0, y: 0 }, data: { title: "Order Pipeline" } },
  { id: "n2", position: { x: 200, y: 0 }, data: { title: "Risk Check" } },
  { id: "n3", position: { x: 400, y: 0 }, data: { title: "Settlement" } },
  { id: "n4", position: { x: 600, y: 0 }, data: { title: "Reconciliation" } },
  { id: "n5", position: { x: 800, y: 0 }, data: { title: "Audit Log" } },
];

const meta: Meta = {
  title: "Flow/NodeSearch",
};

export default meta;
type Story = StoryObj;

const CanvasWrap = ({ children }: { children: React.ReactNode }) => (
  <div style={{ width: 800, height: 400 }}>
    <ReactFlowProvider>
      <ReactFlow nodes={sampleNodes} edges={[]} fitView>
        <Background />
        {children}
      </ReactFlow>
    </ReactFlowProvider>
  </div>
);

export const Inline: Story = {
  render: () => (
    <CanvasWrap>
      <div className="absolute right-4 top-4 z-50">
        <NodeSearch />
      </div>
    </CanvasWrap>
  ),
};

export const InDialog: Story = {
  render: () => (
    <CanvasWrap>
      <NodeSearchDialog open onOpenChange={() => {}} />
    </CanvasWrap>
  ),
};
