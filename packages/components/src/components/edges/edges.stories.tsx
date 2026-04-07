import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { edgeTypes } from "./index";
import { nodeTypes } from "../flow-nodes";

const meta: Meta = {
  title: "Components/Edges",
};

export default meta;
type Story = StoryObj;

const twoNodes = [
  {
    id: "1",
    type: "initiation",
    position: { x: 50, y: 150 },
    data: { label: "Source Node", type: "initiation" },
  },
  {
    id: "2",
    type: "ending",
    position: { x: 400, y: 150 },
    data: { label: "Target Node", type: "ending" },
  },
];

export const Animated: Story = {
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodes={twoNodes}
          edges={[
            { id: "e1-2", source: "1", target: "2", type: "animated" },
          ]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const Success: Story = {
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodes={twoNodes}
          edges={[
            { id: "e1-2", source: "1", target: "2", type: "success" },
          ]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const Running: Story = {
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodes={twoNodes}
          edges={[
            { id: "e1-2", source: "1", target: "2", type: "running" },
          ]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const Failed: Story = {
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodes={twoNodes}
          edges={[
            { id: "e1-2", source: "1", target: "2", type: "failed" },
          ]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const AllEdgeTypes: Story = {
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[800px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodes={[
            {
              id: "1",
              type: "initiation",
              position: { x: 50, y: 50 },
              data: { label: "Start", type: "initiation" },
            },
            {
              id: "2",
              type: "regular",
              position: { x: 350, y: 50 },
              data: { label: "Step A", type: "regular" },
            },
            {
              id: "3",
              type: "running",
              position: { x: 350, y: 200 },
              data: { label: "Step B", type: "running" },
            },
            {
              id: "4",
              type: "ending",
              position: { x: 650, y: 125 },
              data: { label: "End", type: "ending" },
            },
          ]}
          edges={[
            { id: "e1-2", source: "1", target: "2", type: "success" },
            { id: "e2-3", source: "2", target: "3", type: "running" },
            { id: "e3-4", source: "3", target: "4", type: "animated" },
          ]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};
