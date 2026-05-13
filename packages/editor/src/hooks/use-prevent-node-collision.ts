import { useCallback, useRef } from "react";
import { useReactFlow, type Node, type NodeMouseHandler } from "@xyflow/react";
import { updateNodePosition } from "../stores/flow.store";

/**
 * Reverts a dragged node back to its pre-drag position when it ends up
 * intersecting any other node. Uses React Flow's built-in
 * `getIntersectingNodes()` (AABB) — the same algorithm xyflow's
 * `node-collision-algorithms` repo recommends for rectangular nodes.
 */
export function usePreventNodeCollision() {
  const { getIntersectingNodes } = useReactFlow();
  const startPosRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  const onNodeDragStart: NodeMouseHandler = useCallback((_, node) => {
    startPosRef.current.set(node.id, { ...node.position });
  }, []);

  const onNodeDragStop: NodeMouseHandler = useCallback(
    (_, node) => {
      const intersections = getIntersectingNodes(node as Node);
      const previous = startPosRef.current.get(node.id);
      if (intersections.length > 0 && previous) {
        updateNodePosition(node.id, previous);
      }
      startPosRef.current.delete(node.id);
    },
    [getIntersectingNodes],
  );

  return { onNodeDragStart, onNodeDragStop };
}
