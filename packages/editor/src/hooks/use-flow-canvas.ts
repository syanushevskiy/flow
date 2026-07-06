import { useCallback, useMemo } from "react";
import { useSnapshot } from "valtio";
import type {
  OnSelectionChangeFunc,
  Viewport,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  Connection,
} from "@xyflow/react";
import type { FixedLayoutNode, NodeExecution } from "com.db.tws.xsight.flow.api";
import { toNodeRenderData } from "com.db.tws.xsight.flow.components";
import { useInternalFlow } from "./use-flow";
import { useNodeActionCallbacks } from "./use-node-action-callbacks";
import { useEditMode } from "./use-edit-mode";
import { applyNodeChanges, applyEdgeChanges, addEdge } from "../stores/flow.store";
import { selectNode, selectEdge, resetSelection } from "../stores/selection.store";
import { renderGateState } from "../stores/render-gate.store";
import { executionState } from "../stores/execution.store";

const NO_NODES: never[] = [];

interface RenderNodeCacheEntry {
  /** The overlay slice baked into `rendered.data` (reference identity). */
  execution: NodeExecution | undefined;
  dimmed: boolean;
  rendered: FixedLayoutNode;
}

/**
 * Cache: domain node → the React Flow node we hand the canvas. Keyed by the
 * valtio snapshot node, whose identity is stable while the node is
 * unchanged — so untouched nodes keep a stable `data` reference and never
 * re-render through the memoised node component (a viewport tick or an
 * unrelated node's change costs nothing).
 *
 * The entry also pins the execution overlay inputs by reference: the
 * execution store preserves per-node slice identity across ticks for
 * unchanged nodes, so a tick re-projects O(changed nodes) — the rest hit
 * the cache and React Flow's memoised components skip them entirely.
 */
const renderNodeCache = new WeakMap<object, RenderNodeCacheEntry>();

/**
 * Projects a store node onto its React Flow node: same id/type/position and
 * React Flow internals, but `data` is replaced by the render projection
 * ({@link toNodeRenderData}) — top-level display fields + `form` — plus the
 * editor-injected execution overlay slice (`execution`, `dimmed`). The
 * host's free-form `node.data` is intentionally dropped from what the
 * canvas sees, and `toNodeRenderData` itself stays a pure document
 * projection: overlay state is composed here, at the canvas boundary.
 */
function toRenderNode(
  node: FixedLayoutNode,
  execution: NodeExecution | undefined,
  dimmed: boolean,
): FixedLayoutNode {
  const cached = renderNodeCache.get(node);
  if (cached && cached.execution === execution && cached.dimmed === dimmed) {
    return cached.rendered;
  }
  const rf: FixedLayoutNode = {
    ...node,
    // NodeRenderData is a known-shaped object; React Flow types `data` as an
    // open Record, so widen through `unknown` (no structural overlap to assert).
    data: {
      ...toNodeRenderData(node),
      ...(execution !== undefined ? { execution } : {}),
      ...(dimmed ? { dimmed } : {}),
    } as unknown as Record<string, unknown>,
  };
  renderNodeCache.set(node, { execution, dimmed, rendered: rf });
  return rf;
}

export function useFlowCanvas() {
  const { nodes, edges, viewport, selectNodes, setViewport } = useInternalFlow();
  const nodeActionCallbacks = useNodeActionCallbacks();
  const { isEditMode } = useEditMode();
  // Until the freshly-loaded document's layout has committed positions,
  // hand React Flow no nodes/edges — so each node mounts once, already at
  // its ELK position, instead of flashing at the origin and re-rendering.
  const { layoutReady } = useSnapshot(renderGateState);
  // Execution overlay: the snapshot subscribes this hook to overlay changes
  // (ticks, focus), while the projection below reads the RAW store so the
  // per-node slice references preserved by `applyExecutionState` survive
  // into the render cache.
  const executionSnap = useSnapshot(executionState);

  // Project domain nodes → React Flow nodes (render `data` + overlay).
  // Memoised on the nodes array and overlay identity; per-node identity is
  // preserved via `renderNodeCache`, so an execution tick re-renders only
  // the nodes whose slice actually changed — and never touches layout.
  const renderNodes = useMemo(() => {
    const overlayNodes = executionState.nodes;
    const focus = executionState.focus;
    return nodes.map((node) =>
      toRenderNode(
        node,
        overlayNodes[node.id],
        // Focused context that never reached this node → dimmed. Nodes the
        // focused snapshot covers stay at full strength.
        focus !== null && overlayNodes[node.id] === undefined,
      ),
    );
  }, [nodes, executionSnap.nodes, executionSnap.focus]);

  // Focus-mode edge dimming: edges the focused context did not traverse
  // carry `data.dimmed` (rendered as `data-dimmed` + reduced opacity by the
  // edge components). Without focus, the store edges pass through untouched.
  const renderEdges = useMemo(() => {
    const focus = executionState.focus;
    if (focus === null) return edges;
    const traversed = new Set(focus.traversedEdgeIds);
    return edges.map((edge) =>
      traversed.has(edge.id) ? edge : { ...edge, data: { ...edge.data, dimmed: true } },
    );
  }, [edges, executionSnap.focus]);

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
    nodes: layoutReady ? renderNodes : NO_NODES,
    edges: layoutReady ? renderEdges : NO_NODES,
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
