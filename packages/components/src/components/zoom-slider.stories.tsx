import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactFlow, ReactFlowProvider, Background, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ZoomSlider } from "./zoom-slider";

const sampleNodes: Node[] = [
  { id: "n1", position: { x: 0, y: 0 }, data: { title: "Start" } },
  { id: "n2", position: { x: 200, y: 100 }, data: { title: "Middle" } },
  { id: "n3", position: { x: 400, y: 0 }, data: { title: "End" } },
];

const meta: Meta = {
  title: "Flow/ZoomSlider",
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

export const Horizontal: Story = {
  render: () => (
    <CanvasWrap>
      <ZoomSlider position="bottom-center" />
    </CanvasWrap>
  ),
};

export const Vertical: Story = {
  render: () => (
    <CanvasWrap>
      <ZoomSlider position="bottom-left" orientation="vertical" />
    </CanvasWrap>
  ),
};
