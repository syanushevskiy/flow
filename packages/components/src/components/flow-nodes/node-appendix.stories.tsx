import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { NodeAppendix } from "./node-appendix";
import { NodeAppendixList } from "./node-appendix-list";
import { AppendixContext } from "./appendix-context";
import { BaseNode } from "./base-node";
import type { AppendixEntry } from "./node-appendix.utils";

function CanvasWrapper({
  children,
  width = 520,
  height = 320,
}: {
  children: React.ReactNode;
  width?: number;
  height?: number;
}) {
  return (
    <ReactFlowProvider>
      <div style={{ width, height }}>
        <ReactFlow nodes={[]} edges={[]} fitView>
          {children}
        </ReactFlow>
      </div>
    </ReactFlowProvider>
  );
}

const meta: Meta = {
  title: "Flow/NodeAppendix",
};

export default meta;
type Story = StoryObj;

/* -------------------------------------------------------------------------- */
/*  NodeAppendix (raw container)                                              */
/* -------------------------------------------------------------------------- */

const FRAME_STYLE: React.CSSProperties = {
  position: "relative",
  width: 240,
  padding: "16px",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  background: "hsl(var(--card))",
  textAlign: "center",
};

/** Plain string content with each position to show how the panel attaches. */
export const PositionTop: Story = {
  render: () => (
    <div style={FRAME_STYLE}>
      Node body
      <NodeAppendix position="top">label</NodeAppendix>
    </div>
  ),
};

export const PositionBottom: Story = {
  render: () => (
    <div style={FRAME_STYLE}>
      Node body
      <NodeAppendix position="bottom">label</NodeAppendix>
    </div>
  ),
};

export const PositionLeft: Story = {
  render: () => (
    <div style={{ ...FRAME_STYLE, marginLeft: 260 }}>
      Node body
      <NodeAppendix position="left">label</NodeAppendix>
    </div>
  ),
};

export const PositionRight: Story = {
  render: () => (
    <div style={{ ...FRAME_STYLE, marginRight: 260 }}>
      Node body
      <NodeAppendix position="right">label</NodeAppendix>
    </div>
  ),
};

/* -------------------------------------------------------------------------- */
/*  NodeAppendixList (multi-row dl renderer)                                  */
/* -------------------------------------------------------------------------- */

const SAMPLE_ENTRIES: AppendixEntry[] = [
  { label: "Action ID", value: "validation", type: "text" },
  {
    label: "SQL Query",
    value: 'Select * from\nUsers\nWHERE user = "Vlad"',
    type: "pre",
  },
];

export const ListWithMixedRows: Story = {
  render: () => (
    <div style={FRAME_STYLE}>
      Node body
      <NodeAppendix position="bottom">
        <NodeAppendixList entries={SAMPLE_ENTRIES} />
      </NodeAppendix>
    </div>
  ),
};

export const PreservesNewlines: Story = {
  render: () => (
    <div style={FRAME_STYLE}>
      Pre row preserves <code>\n</code>
      <NodeAppendix position="bottom">
        <NodeAppendixList
          entries={[
            {
              label: "Migration",
              value: "BEGIN;\n  ALTER TABLE users\n  ADD COLUMN x int;\nCOMMIT;",
              type: "pre",
            },
          ]}
        />
      </NodeAppendix>
    </div>
  ),
};

/* -------------------------------------------------------------------------- */
/*  BaseNode integration                                                      */
/* -------------------------------------------------------------------------- */

/** BaseNode auto-derives appendix rows from `data` when context is enabled. */
export const BaseNodeWithStructuredData: Story = {
  render: () => (
    <CanvasWrapper>
      <AppendixContext.Provider value={{ enabledFor: () => true }}>
        <div style={{ position: "absolute", left: 40, top: 40 }}>
          <BaseNode
            nodeId="demo"
            title="Validate Request"
            data={{
              id: { label: "Action ID", value: "validation", type: "text" },
              sql: {
                label: "SQL Query",
                value: 'Select * from\nUsers\nWHERE user = "Vlad"',
                type: "pre",
              },
            }}
          />
        </div>
      </AppendixContext.Provider>
    </CanvasWrapper>
  ),
};

/** With no structured entries the appendix falls back to the node title. */
export const BaseNodeWithTitleFallback: Story = {
  render: () => (
    <CanvasWrapper>
      <AppendixContext.Provider value={{ enabledFor: () => true }}>
        <div style={{ position: "absolute", left: 40, top: 40 }}>
          <BaseNode nodeId="demo" title="No structured data" />
        </div>
      </AppendixContext.Provider>
    </CanvasWrapper>
  ),
};

/** Per-node toggle button — visible only when context provides onToggle. */
export const BaseNodeWithPerNodeToggle: Story = {
  render: () => (
    <CanvasWrapper>
      <AppendixContext.Provider
        value={{
          enabledFor: () => true,
          onToggle: () => {
            // Storybook stub — toolbar wiring would call the editor's
            // toggleNodeAppendix action instead.
          },
        }}
      >
        <div style={{ position: "absolute", left: 40, top: 40 }}>
          <BaseNode nodeId="demo" title="Click the corner toggle" />
        </div>
      </AppendixContext.Provider>
    </CanvasWrapper>
  ),
};
