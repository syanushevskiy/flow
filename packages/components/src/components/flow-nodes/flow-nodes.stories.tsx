import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { nodeTypes } from "./index";

const meta: Meta = {
  title: "Components/Flow Nodes",
};

export default meta;
type Story = StoryObj;

export const AllNodeTypes: Story = {
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[900px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={[
            {
              id: "1",
              type: "initiation",
              position: { x: 50, y: 150 },
              data: { label: "Start Node", type: "initiation" },
            },
            {
              id: "2",
              type: "regular",
              position: { x: 350, y: 150 },
              data: { label: "Process Node", type: "regular" },
            },
            {
              id: "3",
              type: "running",
              position: { x: 650, y: 30 },
              data: { label: "Running Node", type: "running" },
            },
            {
              id: "4",
              type: "failed",
              position: { x: 650, y: 150 },
              data: { label: "Failed Node", type: "failed" },
            },
            {
              id: "5",
              type: "ending",
              position: { x: 950, y: 250 },
              data: { label: "End Node", type: "ending" },
            },
          ]}
          edges={[
            { id: "e1-2", source: "1", target: "2" },
            { id: "e2-3", source: "2", target: "3" },
            { id: "e2-4", source: "2", target: "4" },
            { id: "e2-5", source: "2", target: "5" },
          ]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const InitiationNodeStory: Story = {
  name: "InitiationNode",
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={[
            {
              id: "1",
              type: "initiation",
              position: { x: 200, y: 150 },
              data: { label: "Start Node", type: "initiation" },
            },
          ]}
          edges={[]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const RegularNodeStory: Story = {
  name: "RegularNode",
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={[
            {
              id: "1",
              type: "regular",
              position: { x: 200, y: 150 },
              data: { label: "Process Node", type: "regular" },
            },
          ]}
          edges={[]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const RunningNodeStory: Story = {
  name: "RunningNode",
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={[
            {
              id: "1",
              type: "running",
              position: { x: 200, y: 150 },
              data: { label: "Running Node", type: "running" },
            },
          ]}
          edges={[]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const FailedNodeStory: Story = {
  name: "FailedNode",
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={[
            {
              id: "1",
              type: "failed",
              position: { x: 200, y: 150 },
              data: { label: "Failed Node", type: "failed" },
            },
          ]}
          edges={[]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};

export const EndingNodeStory: Story = {
  name: "EndingNode",
  render: () => (
    <ReactFlowProvider>
      <div className="h-[400px] w-[600px]">
        <ReactFlow
          nodeTypes={nodeTypes}
          nodes={[
            {
              id: "1",
              type: "ending",
              position: { x: 200, y: 150 },
              data: { label: "End Node", type: "ending" },
            },
          ]}
          edges={[]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  ),
};
