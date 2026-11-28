import { forwardRef, memo } from "react";
import { type NodeProps } from "@xyflow/react";
import { ArrowUpRight, Layers } from "lucide-react";
import { NodePrimitive } from "./node-primitive";
import { NodeHeader } from "./node-header";
import { NodeStatusTag } from "./node-status-tag";
import { StatusRing } from "./status-ring";
import { useSubflowNode } from "./hooks/use-subflow-node";
import { composeRefs } from "../../lib/compose-refs";
import { cn } from "../../lib/cn";

/**
 * `subflow` node — a workflow step whose internal behaviour is itself
 * a full flow. Clicking the body asks the host to load that subflow
 * (emits `NODE_OPEN_CLICK` via `onOpenClick(nodeId, subflowId)`).
 *
 * Visual contract:
 *  - dashed border + `Layers` icon in the header + `ArrowUpRight`
 *    indicator top-right (the "leads somewhere" affordance).
 *  - When `data.status` is a `RingStatus` (`running` | `failed` |
 *    `success`) the node renders the matching `StatusRing` so a subflow
 *    step in progress reads exactly like a `RunningNode` — except
 *    clicking it drills in. The progress wave circles or crosses the
 *    ring like on any other node.
 *  - `data.subflowId` is required for the click to do anything; without
 *    it the node still renders but the click is a no-op.
 *
 * All logic lives in {@link useSubflowNode}; this component is just
 * the hook call + JSX, per `doc/guidelines.md`.
 */
export const SubflowNode = memo(
  forwardRef<HTMLDivElement, NodeProps>(({ id, data, selected }, ref) => {
    const sf = useSubflowNode({ nodeId: id, data: data as Record<string, unknown> });

    return (
      <NodePrimitive
        ref={composeRefs(ref, sf.innerRef)}
        nodeId={id}
        selected={selected}
        handleOffset={sf.ringGeometry.handleOffset}
        className={cn(
          "border-dashed border-2 border-primary/40 cursor-pointer transition-shadow",
          "hover:border-primary hover:shadow-md",
          // Outer rings overflow the node box; inset rings stay within it.
          sf.ringStatus && sf.ringType !== "inset" && "overflow-visible",
        )}
        data-subflow-id={sf.subflowId}
        data-status={sf.ringStatus}
      >
        {sf.ringStatus && sf.ringType && (
          <StatusRing
            status={sf.ringStatus}
            height={sf.nodeHeight}
            border={sf.nodeBorder}
            nodeId={id}
            variant={sf.ringType}
          />
        )}
        <div
          role="button"
          tabIndex={0}
          aria-label={`Open subflow ${sf.title || sf.subflowId}`}
          onClick={sf.onOpen}
          onKeyDown={sf.onKey}
          className="contents"
        >
          <NodeHeader
            title={sf.title}
            subtitle={sf.subtitle}
            icon={<Layers className="h-4 w-4 text-primary" />}
          />
          {sf.ringStatus && <NodeStatusTag status={sf.ringStatus} label={sf.statusLabel} />}
          <ArrowUpRight
            className="absolute right-2 top-2 h-4 w-4 text-primary/70 pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </NodePrimitive>
    );
  }),
);

SubflowNode.displayName = "SubflowNode";
