import { NodeToolbar, Position } from "@xyflow/react";
import { AnchoredPanel, EdgeToolbar } from "com.db.tws.xsight.flow.components";
import {
  EDGE_POPOVER_OFFSET,
  NODE_POPOVER_OFFSET,
  usePropertiesPopover,
} from "../hooks/use-properties-popover";
import { PropertiesForm, EdgePropertiesForm } from "./properties-form";

/**
 * The Properties form, opened right next to the selected node or edge:
 * under (or, near the bottom of the canvas, above) the node, or at the
 * edge's label — the same overlay mechanism as the on-node context preview,
 * so it tracks the element through pan, zoom and drag at screen scale and
 * never touches layout. The one properties surface in every mode: editable
 * in edit mode, read-only (fields disabled, no Save / Cancel) otherwise.
 *
 * Non-modal: the canvas stays live behind it. Drag its header to move it
 * off what it covers, drag its corner grip (or use the expand toggle) to
 * make it bigger — it keeps travelling with its element either way, and
 * never leaves the canvas. Save writes the values, emits `NODE_UPDATED` /
 * `EDGE_UPDATED` with exactly what changed, and closes; Cancel, × and
 * Escape close without saving.
 *
 * Must be rendered inside `<ReactFlow>` (it reads React Flow's store).
 */
export function PropertiesPopover() {
  const { target, readOnly, placement, maxSize, close } = usePropertiesPopover();
  if (!target) return null;

  const position = placement.side === "top" ? Position.Top : Position.Bottom;
  const formMode = readOnly ? "display" : "edit";
  // Save / Cancel exist only in an editable form.
  const formActions = readOnly ? {} : { onSaved: close, onCancel: close };
  const panel = (
    <AnchoredPanel
      // Fresh panel per element: its position/size and the form's half-typed
      // values never carry over from one node or edge to the next.
      key={`${target.kind}:${target.id}`}
      // `data-properties-popover` = PROPERTIES_POPOVER_ATTR: presses inside
      // the panel are never "outside" presses that dismiss it.
      data-properties-popover=""
      data-testid="properties-popover"
      data-anchor-kind={target.kind}
      data-anchor-id={target.id}
      data-side={placement.side}
      data-align={placement.align}
      data-readonly={readOnly}
      title={target.title}
      subtitle={target.subtitle}
      onClose={close}
      closeLabel="Close properties"
      maxHeight={placement.maxHeight}
      movable
      resizable
      anchorSide={placement.side}
      anchorAlign={placement.align}
      maxSize={maxSize}
    >
      {target.kind === "node" ? (
        <PropertiesForm node={target.node} mode={formMode} layout="stacked" {...formActions} />
      ) : (
        <EdgePropertiesForm edge={target.edge} mode={formMode} layout="stacked" {...formActions} />
      )}
    </AnchoredPanel>
  );

  return target.kind === "node" ? (
    <NodeToolbar
      nodeId={target.id}
      isVisible
      position={position}
      align={placement.align}
      offset={NODE_POPOVER_OFFSET}
      className="nodrag nopan"
    >
      {panel}
    </NodeToolbar>
  ) : (
    <EdgeToolbar
      edgeId={target.id}
      isVisible
      position={position}
      align={placement.align}
      offset={EDGE_POPOVER_OFFSET}
      className="nodrag nopan"
    >
      {panel}
    </EdgeToolbar>
  );
}
