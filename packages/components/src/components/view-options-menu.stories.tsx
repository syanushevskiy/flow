import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Panel,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { EdgeRouting, RingType } from "com.db.tws.xsight.flow.api";
import { DEFAULT_NODE_SPACING, WAVE_SIZE, type LayoutDirection } from "com.db.tws.xsight.flow.core";
import { ViewOptionsMenu } from "./view-options-menu";

const sampleNodes: Node[] = [
  { id: "a", position: { x: 0, y: 0 }, data: { label: "A" } },
  { id: "b", position: { x: 200, y: 0 }, data: { label: "B" } },
  { id: "c", position: { x: 400, y: 0 }, data: { label: "C" } },
];

const sampleEdges: Edge[] = [
  { id: "a-b", source: "a", target: "b" },
  { id: "b-c", source: "b", target: "c" },
];

const meta: Meta = {
  title: "Flow/ViewOptionsMenu",
};

export default meta;
type Story = StoryObj;

function CanvasWithMenu({ animationPaused = false }: { animationPaused?: boolean }) {
  const [direction, setDirection] = useState<LayoutDirection>("horizontal");
  const [nodeSpacing, setNodeSpacing] = useState<number>(DEFAULT_NODE_SPACING);
  const [edgeRouting, setEdgeRouting] = useState<EdgeRouting>("ORTHOGONAL");
  const [ringType, setRingType] = useState<RingType>("outer");
  const [darkMode, setDarkMode] = useState(false);
  const [cometAnimation, setCometAnimation] = useState(true);
  const [waveSize, setWaveSize] = useState<number>(WAVE_SIZE.default);
  return (
    <div style={{ width: 900, height: 520 }}>
      <ReactFlowProvider>
        <ReactFlow nodes={sampleNodes} edges={sampleEdges} fitView>
          <Background />
          <Panel position="top-right">
            <ViewOptionsMenu
              direction={direction}
              onDirectionChange={setDirection}
              nodeSpacing={nodeSpacing}
              onNodeSpacingChange={setNodeSpacing}
              edgeRouting={edgeRouting}
              onEdgeRoutingChange={setEdgeRouting}
              ringType={ringType}
              onRingTypeChange={setRingType}
              darkMode={darkMode}
              onDarkModeChange={setDarkMode}
              cometAnimation={cometAnimation}
              onCometAnimationChange={setCometAnimation}
              animationPaused={animationPaused}
              waveSize={waveSize}
              onWaveSizeChange={setWaveSize}
            />
          </Panel>
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}

export const Interactive: Story = {
  render: () => <CanvasWithMenu />,
};

/** A busy canvas: the animation is on but held still — the switch says why. */
export const AnimationPaused: Story = {
  render: () => <CanvasWithMenu animationPaused />,
};
