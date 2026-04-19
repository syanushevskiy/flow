import { useRef, useState, useEffect } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { Download, Trash2 } from "lucide-react";
import { NodePrimitive } from "./node-primitive";
import { NodeFold } from "./node-fold";
import { NodeHeader } from "./node-header";
import { NodeStatusTag } from "./node-status-tag";
import { NodeActions } from "./node-actions";
import { StatusRing, RING_GAP, type RingStatus } from "./status-ring";
import { BaseNode, type BaseNodeProps } from "./base-node";
import type { FlowMode } from "com.db.tws.xsight.flow.core";
import { nodeTypes } from "./index";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function FlowWrapper({
  children,
  height = 300,
  width = 400,
}: {
  children: React.ReactNode;
  height?: number;
  width?: number;
}) {
  return (
    <ReactFlowProvider>
      <div style={{ height, width }}>
        <ReactFlow
          nodeTypes={{ preview: () => children }}
          nodes={[{ id: "1", type: "preview", position: { x: 60, y: 40 }, data: {} }]}
          edges={[]}
          fitView
        />
      </div>
    </ReactFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Meta                                                                       */
/* -------------------------------------------------------------------------- */

const meta: Meta = {
  title: "Components/Flow Nodes",
};

export default meta;
type Story = StoryObj;

/* -------------------------------------------------------------------------- */
/*  NodePrimitive — Minimal Shell                                              */
/* -------------------------------------------------------------------------- */

export const PrimitiveMinimal: Story = {
  name: "NodePrimitive Minimal",
  render: () => (
    <FlowWrapper>
      <NodePrimitive nodeId="prim-1">
        <div className="p-4 text-center text-sm">
          <p className="font-semibold">Minimal node</p>
          <p className="text-muted-foreground text-xs mt-1">No fold, header, or footer</p>
        </div>
      </NodePrimitive>
    </FlowWrapper>
  ),
};

/* -------------------------------------------------------------------------- */
/*  NodePrimitive — Custom Node Style                                          */
/* -------------------------------------------------------------------------- */

export const CustomNodeStyle: Story = {
  render: () => (
    <FlowWrapper>
      <NodePrimitive nodeId="custom-1" variant="initiation">
        <div className="flex items-center gap-3 p-3">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">
            A
          </div>
          <div>
            <p className="text-sm font-semibold">Agent Node</p>
            <p className="text-xs text-muted-foreground">Custom layout</p>
          </div>
        </div>
        <div className="border-t px-3 py-2 text-xs text-muted-foreground">3 connections</div>
      </NodePrimitive>
    </FlowWrapper>
  ),
};

/* -------------------------------------------------------------------------- */
/*  Cherry-Pick Composition                                                    */
/* -------------------------------------------------------------------------- */

function CherryPickNode() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(100);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <NodePrimitive
      ref={ref}
      nodeId="cherry-1"
      selected
      handleOffset={RING_GAP}
      style={{ overflow: "visible" }}
    >
      <StatusRing status="success" height={height} />
      <NodeFold />
      <NodeHeader title="Composed" subtitle="cherry-picked parts" />
      <div className="px-3 py-2 text-xs text-muted-foreground">Custom content here</div>
      <NodeStatusTag status="success" />
      <NodeActions />
    </NodePrimitive>
  );
}

export const CherryPickComposition: Story = {
  name: "Cherry-Pick Composition",
  render: () => (
    <FlowWrapper height={350} width={450}>
      <CherryPickNode />
    </FlowWrapper>
  ),
};

/* -------------------------------------------------------------------------- */
/*  BaseNode Playground                                                        */
/* -------------------------------------------------------------------------- */

type PlaygroundArgs = Pick<
  BaseNodeProps,
  "title" | "subtitle" | "selected" | "variant" | "showSourceHandle" | "showTargetHandle" | "mode"
> & {
  ringStatus: RingStatus | "none";
};

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "BaseNode Playground",
  args: {
    title: "My Node",
    subtitle: "description",
    selected: false,
    ringStatus: "none",
    variant: "default",
    mode: "edit",
    showSourceHandle: true,
    showTargetHandle: true,
  },
  argTypes: {
    title: { control: "text" },
    subtitle: { control: "text" },
    selected: { control: "boolean" },
    ringStatus: {
      control: "select",
      options: ["none", "success", "running", "failed"],
    },
    variant: {
      control: "select",
      options: ["default", "initiation", "ending"],
    },
    mode: {
      control: "select",
      options: ["read", "edit", "submit"],
    },
    showSourceHandle: { control: "boolean" },
    showTargetHandle: { control: "boolean" },
  },
  render: (args) => {
    const status = args.ringStatus === "none" ? undefined : args.ringStatus;
    return (
      <FlowWrapper>
        <BaseNode
          nodeId="playground-1"
          title={args.title}
          subtitle={args.subtitle}
          selected={args.selected}
          ringStatus={status}
          variant={args.variant}
          mode={args.mode}
          showSourceHandle={args.showSourceHandle}
          showTargetHandle={args.showTargetHandle}
        />
      </FlowWrapper>
    );
  },
};

/* -------------------------------------------------------------------------- */
/*  Status Ring                                                                */
/* -------------------------------------------------------------------------- */

export const StatusRingDemo: Story = {
  name: "Status Ring",
  render: () => (
    <ReactFlowProvider>
      <div className="flex gap-16 p-8">
        {(["success", "running", "failed"] as const).map((status) => (
          <div key={status} className="flex flex-col items-center gap-2">
            <div style={{ height: 180, width: 380 }}>
              <ReactFlow
                nodeTypes={{
                  [`demo-${status}`]: () => (
                    <BaseNode
                      nodeId={`ring-${status}`}
                      title={status.charAt(0).toUpperCase() + status.slice(1)}
                      subtitle="status demo"
                      ringStatus={status}
                    />
                  ),
                }}
                nodes={[
                  {
                    id: status,
                    type: `demo-${status}`,
                    position: { x: 60, y: 20 },
                    data: {},
                  },
                ]}
                edges={[]}
                fitView
              />
            </div>
            <span className="text-xs text-muted-foreground">{status}</span>
          </div>
        ))}
      </div>
    </ReactFlowProvider>
  ),
};

/* -------------------------------------------------------------------------- */
/*  Inset Ring                                                                 */
/* -------------------------------------------------------------------------- */

export const InsetRingDemo: Story = {
  name: "Inset Ring",
  render: () => (
    <ReactFlowProvider>
      <div className="flex gap-16 p-8">
        {(["success", "running", "failed"] as const).map((status) => (
          <div key={status} className="flex flex-col items-center gap-2">
            <div style={{ height: 180, width: 380 }}>
              <ReactFlow
                nodeTypes={{
                  [`demo-inset-${status}`]: () => (
                    <BaseNode
                      nodeId={`inset-${status}`}
                      title={status.charAt(0).toUpperCase() + status.slice(1)}
                      subtitle="inset ring"
                      ringStatus={status}
                      ringVariant="inset"
                    />
                  ),
                }}
                nodes={[
                  {
                    id: status,
                    type: `demo-inset-${status}`,
                    position: { x: 60, y: 20 },
                    data: {},
                  },
                ]}
                edges={[]}
                fitView
              />
            </div>
            <span className="text-xs text-muted-foreground">{status} (inset)</span>
          </div>
        ))}
      </div>
    </ReactFlowProvider>
  ),
};

/* -------------------------------------------------------------------------- */
/*  Custom Actions (ReactNode slot)                                            */
/* -------------------------------------------------------------------------- */

export const CustomActions: Story = {
  render: () => (
    <FlowWrapper>
      <BaseNode
        nodeId="custom-actions"
        title="Custom Actions"
        subtitle="with action slot"
        actions={
          <>
            <button
              type="button"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <Download className="h-3 w-3" />
              Export
            </button>
            <button
              type="button"
              className="flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 transition-colors"
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </button>
          </>
        }
      />
    </FlowWrapper>
  ),
};

/* -------------------------------------------------------------------------- */
/*  FlowNodeAction — structured actions via data                               */
/* -------------------------------------------------------------------------- */

export const SingleAction: Story = {
  name: "FlowNodeAction — Single",
  render: () => (
    <FlowWrapper>
      <BaseNode
        nodeId="single-action"
        title="Single Action"
        subtitle="one button, left-aligned"
        customActions={[{ actionId: "export", label: "Export", icon: "download" }]}
      />
    </FlowWrapper>
  ),
};

export const TwoActions: Story = {
  name: "FlowNodeAction — Pair",
  render: () => (
    <FlowWrapper>
      <BaseNode
        nodeId="two-actions"
        title="Two Actions"
        subtitle="left and right buttons"
        customActions={[
          { actionId: "run", label: "Run", icon: "play" },
          { actionId: "configure", label: "Configure", icon: "settings" },
        ]}
      />
    </FlowWrapper>
  ),
};

export const OverflowActions: Story = {
  name: "FlowNodeAction — Overflow",
  render: () => (
    <FlowWrapper>
      <BaseNode
        nodeId="overflow-actions"
        title="Many Actions"
        subtitle="left button + dropdown"
        customActions={[
          { actionId: "approve", label: "Approve", icon: "check" },
          { actionId: "reject", label: "Reject", icon: "x" },
          { actionId: "escalate", label: "Escalate", icon: "zap" },
          { actionId: "download", label: "Download", icon: "download" },
        ]}
      />
    </FlowWrapper>
  ),
};

/* -------------------------------------------------------------------------- */
/*  With Children                                                              */
/* -------------------------------------------------------------------------- */

export const WithChildren: Story = {
  render: () => (
    <FlowWrapper height={350}>
      <BaseNode nodeId="children-demo" title="Data Transform" subtitle="custom content">
        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Input</span>
            <span>JSON</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Output</span>
            <span>CSV</span>
          </div>
          <div className="h-px bg-border my-1" />
          <div className="text-muted-foreground">3 fields mapped</div>
        </div>
      </BaseNode>
    </FlowWrapper>
  ),
};

/* -------------------------------------------------------------------------- */
/*  Node Modes                                                                 */
/* -------------------------------------------------------------------------- */

export const NodeModes: Story = {
  render: () => (
    <ReactFlowProvider>
      <div className="flex gap-12 p-8">
        {(["read", "edit", "submit"] as FlowMode[]).map((mode) => (
          <div key={mode} className="flex flex-col items-center gap-2">
            <div style={{ height: 220, width: 340 }}>
              <ReactFlow
                nodeTypes={{
                  [`demo-${mode}`]: () => (
                    <BaseNode
                      nodeId={`mode-${mode}`}
                      title={mode.charAt(0).toUpperCase() + mode.slice(1)}
                      subtitle={`${mode} mode`}
                      mode={mode}
                    />
                  ),
                }}
                nodes={[
                  {
                    id: mode,
                    type: `demo-${mode}`,
                    position: { x: 40, y: 20 },
                    data: {},
                  },
                ]}
                edges={[]}
                fitView
              />
            </div>
            <span className="text-xs text-muted-foreground">{mode}</span>
          </div>
        ))}
      </div>
    </ReactFlowProvider>
  ),
};

/* -------------------------------------------------------------------------- */
/*  All Node Types (overview)                                                  */
/* -------------------------------------------------------------------------- */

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
              position: { x: 650, y: 250 },
              data: { label: "Failed Node", type: "failed" },
            },
            {
              id: "5",
              type: "ending",
              position: { x: 950, y: 150 },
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
