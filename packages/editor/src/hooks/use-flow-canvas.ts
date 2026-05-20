import { useCallback } from "react";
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
import { selectNode } from "../stores/selection.store";

export function useFlowCanvas() {
  const { nodes, edges, viewport, selectNodes, setViewport } = useInternalFlow();
  const nodeActionCallbacks = useNodeActionCallbacks();
  const { isEditMode } = useEditMode();

  const onSelectionChange: OnSelectionChangeFunc = useCallback(
    ({ nodes: selectedNodes }) => {
      const ids = selectedNodes.map((n) => n.id);
      selectNodes(ids);
      // Bridge into the sidebar's single-selection store. The Properties
      // panel reads `selectionState.selectedNodeId`; React Flow only writes
      // the array in `flowState`. Without this mirror, clicking a node in
      // the canvas leaves the sidebar showing "Select a node to edit".
      selectNode(ids[0] ?? null);
    },
    [selectNodes],
  );

  const onViewportChange = useCallback(
    (vp: Viewport) => {
      setViewport(vp);
    },
    [setViewport],
  );

  const onNodesChange: OnNodesChange = useCallback((changes) => {
    applyNodeChanges(changes);
  }, []);

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    applyEdgeChanges(changes);
  }, []);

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
    nodes,
    edges,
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
