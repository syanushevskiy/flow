import { AnchoredPanel, CanvasAnchor } from "com.db.tws.xsight.flow.components";
import {
  EDGE_POPOVER_OFFSET,
  NODE_POPOVER_OFFSET,
  PROPERTIES_POPOVER_EXPANDED_SIZE,
  usePropertiesPopover,
} from "../hooks/use-properties-popover";
import { PropertiesForm, EdgePropertiesForm } from "./properties-form";

/**
 * The Properties form, opened right next to the selected node or edge:
 * under (or, near the bottom of the canvas, above) the node, or at the
 * edge's label. It tracks the element through pan, zoom and drag at
 * screen scale and never touches layout, and it sits in the canvas's top
 * layer (`CanvasAnchor`) — above the zoom controls, the minimap and the
 * View menu button, so none of them ever covers a field or the Save row.
 * The one properties surface in every mode: editable in edit mode,
 * read-only (fields disabled, no Save / Cancel) otherwise.
 *
 * Opens 50rem (800px) wide — never wider than the canvas, and slid onto
 * it when it would hang past an edge: sideways for a wide form, and over
 * its node where the canvas is too short to hold it above or below, so
 * its header and Save row are always on screen. Non-modal: the canvas
 * stays live behind it. Drag its header to move it off what it covers,
 * drag its corner grip (or use the expand toggle) to resize it — it keeps
 * travelling with its element either way, and never leaves the canvas.
 * Save writes the values, emits `NODE_UPDATED` / `EDGE_UPDATED` with
 * exactly what changed, and closes; Cancel, × and Escape close without
 * saving.
 *
 * Must be rendered inside `<ReactFlow>` (it reads React Flow's store).
 */
export function PropertiesPopover() {
  const { target, readOnly, placement, maxSize, close } = usePropertiesPopover();
  if (!target) return null;

  const formMode = readOnly ? "display" : "edit";
  // Save / Cancel exist only in an editable form.
  const formActions = readOnly ? {} : { onSaved: close, onCancel: close };

  return (
    <CanvasAnchor
      target={target}
      side={placement.side}
      align={placement.align}
      offset={target.kind === "node" ? NODE_POPOVER_OFFSET : EDGE_POPOVER_OFFSET}
    >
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
        // 50rem = PROPERTIES_POPOVER_WIDTH_REM.
        className="w-[50rem]"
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
        expandedSize={PROPERTIES_POPOVER_EXPANDED_SIZE}
      >
        {target.kind === "node" ? (
          <PropertiesForm node={target.node} mode={formMode} layout="stacked" {...formActions} />
        ) : (
          <EdgePropertiesForm
            edge={target.edge}
            mode={formMode}
            layout="stacked"
            {...formActions}
          />
        )}
      </AnchoredPanel>
    </CanvasAnchor>
  );
}
