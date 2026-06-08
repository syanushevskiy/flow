import { useCallback } from "react";
import { useSnapshot } from "valtio";
import type {
  OnSelectionChangeFunc,
  Viewport,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  Connection,
} from "@xyflow/react";
import { useInternalFlow } from "./use-flow";
import { useNodeActionCallbacks } from "./use-node-action-callbacks";
import { useEditMode } from "./use-edit-mode";
import { applyNodeChanges, applyEdgeChanges, addEdge } from "../stores/flow.store";
import { selectNode, selectEdge, resetSelection } from "../stores/selection.store";
import { renderGateState } from "../stores/render-gate.store";

const NO_NODES: never[] = [];

export function useFlowCanvas() {
  const { nodes, edges, viewport, selectNodes, setViewport } = useInternalFlow();
  const nodeActionCallbacks = useNodeActionCallbacks();
  const { isEditMode } = useEditMode();
  // Until the freshly-loaded document's layout has committed positions,
  // hand React Flow no nodes/edges — so each node mounts once, already at
  // its ELK position, instead of flashing at the origin and re-rendering.
  const { layoutReady } = useSnapshot(renderGateState);

  const onSelectionChange: OnSelectionChangeFunc = useCallback(
    ({ nodes: selectedNodes, edges: selectedEdges }) => {
      const ids = selectedNodes.map((n) => n.id);
      selectNodes(ids);
      // Bridge into the sidebar's single-selection store (the Properties
      // panel reads it; React Flow only writes the canvas array). A node
      // takes priority over an edge; the setters enforce that node and edge
      // selection are mutually exclusive.
      if (ids.length > 0) {
        selectNode(ids[0]);
      } else if (selectedEdges.length > 0) {
        selectEdge(selectedEdges[0].id);
      } else {
        resetSelection();
      }
    },
    [selectNodes],
  );

  const onViewportChange = useCallback(
    (vp: Viewport) => {
      setViewport(vp);
    },
    [setViewport],
  );

  // Selection (and measurement) changes always apply — even in read mode — so
  // nodes/edges stay selectable for viewing their properties. Read mode still
  // blocks position/add/remove changes, so nothing is editable.
  const onNodesChange: OnNodesChange = useCallback(
    (changes) => {
      applyNodeChanges(
        isEditMode
          ? changes
          : changes.filter((c) => c.type === "select" || c.type === "dimensions"),
      );
    },
    [isEditMode],
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      applyEdgeChanges(isEditMode ? changes : changes.filter((c) => c.type === "select"));
    },
    [isEditMode],
  );

  const onConnect: OnConnect = useCallback((connection: Connection) => {
    if (connection.source && connection.target && connection.source !== connection.target) {
      addEdge({
        id: `e-${connection.source}-${connection.target}`,
        source: connection.source,
        target: connection.target,
        type: "animated",
      });
    }
  }, []);

  return {
    nodes: layoutReady ? nodes : NO_NODES,
    edges: layoutReady ? edges : NO_NODES,
    viewport,
    isEditMode,
    nodeActionCallbacks,
    onSelectionChange,
    onViewportChange,
    onNodesChange,
    onEdgesChange,
    onConnect,
  };
}
