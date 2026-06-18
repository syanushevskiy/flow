import { proxy } from "valtio";
import type {
  FixedLayoutNode,
  FlowEdge,
  FlowParent,
  Viewport,
  HierarchyNode,
  FlowData,
} from "com.db.tws.xsight.flow.api";
import {
  deriveFlowState,
  enrichNodeData,
  pruneDanglingEdges,
  type EdgeRoutingData,
} from "com.db.tws.xsight.flow.core";
import {
  applyNodeChanges as rfApplyNodeChanges,
  applyEdgeChanges as rfApplyEdgeChanges,
  type NodeChange,
  type EdgeChange,
} from "@xyflow/react";

interface PristineSnapshot {
  nodes: FixedLayoutNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}

export interface FlowState {
  nodes: FixedLayoutNode[];
  edges: FlowEdge[];
  viewport: Viewport;
  selectedNodeIds: string[];
  /**
   * Document-level parent reference — set when the loaded `FlowDocument`
   * has a `parent` (i.e. the host re-sent the flow in response to a
   * `NODE_OPEN_CLICK`). Drives the back-to-parent pill in the canvas.
   * Cleared on root-flow loads.
   */
  parent: FlowParent | null;
  /** Snapshot of the originally loaded data (server payload or hierarchy). Null until first load. */
  pristine: PristineSnapshot | null;
}

export const flowState = proxy<FlowState>({
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  selectedNodeIds: [],
  parent: null,
  pristine: null,
});

// React Flow mutates these on every interaction (selection, measurement,
// drag-in-progress). They're presentational, not semantic — exclude them
// from the dirty check so simply clicking a node doesn't count as a change.
const VOLATILE_NODE_FIELDS = new Set([
  "selected",
  "dragging",
  "width",
  "height",
  "measured",
  "resizing",
  "positionAbsolute",
]);

function stripVolatile<T extends object>(node: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(node)) {
    if (!VOLATILE_NODE_FIELDS.has(k)) out[k] = (node as Record<string, unknown>)[k];
  }
  return out;
}

/**
 * Structural digest used for the dirty check. JSON.stringify is fine here:
 * flows are small (typically < 200 nodes), the comparison runs on user
 * toolbar render — not in a hot loop — and the implementation is the most
 * boring possible thing. If we ever need to compare on every node change,
 * swap to a streaming hash; do not optimise this until a profile says so.
 */
const fingerprint = <T extends object>(xs: readonly T[]): string =>
  JSON.stringify(xs.map(stripVolatile));

/** Compares current nodes+edges with the pristine snapshot. Viewport, selection, and other volatile per-render fields are excluded — only semantic changes count. */
export function getIsDirty(state: FlowState): boolean {
  if (!state.pristine) return state.nodes.length > 0 || state.edges.length > 0;
  return (
    fingerprint(state.nodes) !== fingerprint(state.pristine.nodes) ||
    fingerprint(state.edges) !== fingerprint(state.pristine.edges)
  );
}

/** Structural deep clone via JSON. Caller is responsible for ensuring the input is JSON-serialisable. */
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/**
 * Snapshots the current nodes/edges/viewport as the new "pristine" baseline
 * — the state Discard Changes restores to.
 *
 * Contract: there are exactly two callers — {@link setFlowData} /
 * {@link setHierarchy} (initial data load) and `useLayoutControls` (once,
 * after the initial auto-layout completes, so post-ELK positions become the
 * official starting state). Do not add new callers without thinking through
 * what users would expect "discard" to restore to after that mutation.
 */
export function capturePristine() {
  flowState.pristine = {
    nodes: clone(flowState.nodes as FixedLayoutNode[]),
    edges: clone(flowState.edges as FlowEdge[]),
    viewport: { ...flowState.viewport },
  };
}

/**
 * Restores the originally loaded flow data ({@link setFlowData} / {@link setHierarchy}).
 * When no pristine snapshot exists (never loaded), falls back to {@link resetFlow}.
 */
export function restorePristine() {
  if (!flowState.pristine) {
    resetFlow();
    return;
  }
  flowState.nodes = clone(flowState.pristine.nodes as FixedLayoutNode[]);
  flowState.edges = clone(flowState.pristine.edges as FlowEdge[]);
  flowState.viewport = { ...flowState.pristine.viewport };
  flowState.selectedNodeIds = [];
}

export function getSelectedNodes(state: FlowState): FixedLayoutNode[] {
  const selected = new Set(state.selectedNodeIds);
  return state.nodes.filter((n) => selected.has(n.id));
}

export function setHierarchy(hierarchy: HierarchyNode[]) {
  const derived = deriveFlowState(hierarchy);
  flowState.nodes = derived.nodes;
  flowState.edges = derived.edges;
  flowState.viewport = derived.viewport;
  capturePristine();
}

/**
 * Drops edges whose `source` or `target` references a node that does not
 * exist in `nodes`, warning once per dropped edge. A dangling edge is a data
 * error in the incoming payload — ELK throws when an edge names a missing
 * node — so we keep the layout alive by ignoring it and make the bad data
 * visible in the console rather than failing silently. Returns the kept edges.
 */
function acceptEdges(nodes: readonly { id: string }[], edges: readonly FlowEdge[]): FlowEdge[] {
  const { valid, dropped } = pruneDanglingEdges(nodes, edges);
  for (const { edge, missing } of dropped) {
    const detail = missing
      .map((endpoint) => `${endpoint} "${endpoint === "source" ? edge.source : edge.target}"`)
      .join(" and ");
    console.warn(
      `[Flow] Ignoring edge "${edge.id}": ${detail} references a node that does not exist.`,
    );
  }
  return valid;
}

/**
 * Sets flow state from a FlowData payload.
 * - `layout` kind: positioned nodes are used as-is.
 * - `hierarchy` kind: positions, edges, and viewport are derived from the tree
 *   (explicit `edges` / `viewport` override the derived values).
 *
 * Edges referencing a missing node are pruned (and warned about) so a bad
 * edge can't take down the layout — see {@link acceptEdges}.
 */
export function setFlowData(flowData: FlowData) {
  if (flowData.kind === "layout") {
    flowState.nodes = flowData.nodes.map((n) => ({
      ...n,
      data: enrichNodeData(n),
    }));
    flowState.edges = acceptEdges(flowState.nodes, flowData.edges ?? []);
    flowState.viewport = flowData.viewport ?? { x: 0, y: 0, zoom: 1 };
    capturePristine();
    return;
  }

  const derived = deriveFlowState(flowData.nodes);
  flowState.nodes = derived.nodes;
  flowState.edges = acceptEdges(flowState.nodes, flowData.edges ?? derived.edges);
  flowState.viewport = flowData.viewport ?? derived.viewport;
  capturePristine();
}

export function addNode(node: FixedLayoutNode) {
  flowState.nodes.push(node);
}

export function removeNode(nodeId: string) {
  flowState.nodes = flowState.nodes.filter((n) => n.id !== nodeId);
  flowState.edges = flowState.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
  flowState.selectedNodeIds = flowState.selectedNodeIds.filter((id) => id !== nodeId);
}

export function updateNodePosition(nodeId: string, position: { x: number; y: number }) {
  const node = flowState.nodes.find((n) => n.id === nodeId);
  if (node) node.position = position;
}

/** Sets (or clears) the document-level parent reference. */
export function setFlowParent(parent: FlowParent | null) {
  flowState.parent = parent;
}

export function setNodePositions(positionedNodes: FixedLayoutNode[]) {
  const byId = new Map(positionedNodes.map((n) => [n.id, n.position]));
  flowState.nodes = flowState.nodes.map((n) => {
    const next = byId.get(n.id);
    return next ? { ...n, position: next } : n;
  });
}

/**
 * Writes ELK-computed routing data onto each FlowEdge's `data.routing`.
 * Edges not present in the map have their `data.routing` cleared so the
 * renderer falls back to the default bezier (e.g. newly-added edges before
 * the next layout pass).
 */
export function setEdgeRoutings(routings: Map<string, EdgeRoutingData>) {
  flowState.edges = flowState.edges.map((e) => {
    const routing = routings.get(e.id);
    const { routing: _, ...restData } = (e.data ?? {}) as Record<string, unknown>;
    return {
      ...e,
      data: routing ? { ...restData, routing } : restData,
    };
  });
}

export function updateNodeData(nodeId: string, data: Partial<Record<string, unknown>>) {
  const node = flowState.nodes.find((n) => n.id === nodeId);
  if (node) {
    node.data = { ...node.data, ...data };
  }
}

/**
 * Updates one of the node's top-level Node fields (title, subTitle, status,
 * description) and mirrors the change into `data` so React Flow renders it.
 *
 * The dual write (top-level + `data`) is intentional: top-level is the
 * authoring surface, `data` is what React Flow's node component receives.
 * Always go through this function to keep them in sync — never mutate
 * `node.title` or `node.data.title` directly.
 */
export function updateNodeField(
  nodeId: string,
  field: "title" | "subTitle" | "status" | "description",
  value: string,
) {
  flowState.nodes = flowState.nodes.map((n) =>
    n.id === nodeId ? { ...n, [field]: value, data: { ...n.data, [field]: value } } : n,
  );
}

/**
 * Replaces a node's title, subTitle, description, and editable data in one
 * shot — the write performed by the Properties panel's Save button.
 *
 * `data` is the full editable bag the form maintains; reserved keys
 * mirrored from top-level fields (`title`, `subTitle`, `description`) are
 * re-applied here so the React Flow node component renders the new values.
 * Status / actions / wave fields the form does not surface stay intact
 * because the form preserves them in its `data` payload.
 *
 * Returns the updated node, or `null` if no node with `nodeId` exists.
 */
export function updateNodeProperties(
  nodeId: string,
  props: {
    title: string;
    subTitle?: string;
    description?: string;
    data: Record<string, unknown>;
  },
): FixedLayoutNode | null {
  let updated: FixedLayoutNode | null = null;
  flowState.nodes = flowState.nodes.map((n) => {
    if (n.id !== nodeId) return n;
    const next = {
      ...n,
      // Drop React Flow's `selected` flag: a Save closes the drawer (the form
      // calls `onSaved`→`resetSelection`). If we kept `selected:true`, React
      // Flow would receive a *new* still-selected node object and re-emit
      // `onSelectionChange` for it, re-populating the selection store right
      // after `resetSelection` cleared it — so the drawer would never close.
      // Emitting it deselected makes the deselect stick. (Edges, selected via
      // the interaction path, don't trigger this re-emit — hence node-only bug.)
      selected: false,
      title: props.title,
      subTitle: props.subTitle,
      description: props.description,
      data: {
        ...props.data,
        title: props.title,
        ...(props.subTitle !== undefined && { subTitle: props.subTitle }),
        ...(props.description !== undefined && { description: props.description }),
      },
    } as FixedLayoutNode;
    updated = next;
    return next;
  });
  return updated;
}

/**
 * Replaces an edge's label and editable `data` — the write performed by the
 * edge Properties panel's Save button. Returns the updated edge, or `null`
 * if no edge matches.
 *
 * `label` is stored top-level on the {@link FlowEdge} (React Flow reads it
 * natively and passes it to the custom edge component); an empty string
 * clears it so the canvas chip disappears. `data` is the full editable bag
 * the form maintains, with reserved keys (e.g. ELK's `data.routing`)
 * preserved by the form — so they survive the round-trip untouched.
 */
export function updateEdgeProperties(
  edgeId: string,
  props: { label?: string; data: Record<string, unknown> },
): FlowEdge | null {
  let updated: FlowEdge | null = null;
  flowState.edges = flowState.edges.map((e) => {
    if (e.id !== edgeId) return e;
    // `selected: false` for the same reason as nodes (see updateNodeProperties):
    // Save closes the drawer, so the saved element must come out deselected.
    const next = {
      ...e,
      selected: false,
      label: props.label || undefined,
      data: props.data,
    } as FlowEdge;
    // Return a deep-plain clone that is a SEPARATE object from the one we
    // store: valtio deep-proxies the stored edge in place (re-wrapping
    // `data.routing` as a proxy), and the editor posts the return value to
    // the host in EDGE_UPDATED — structuredClone/postMessage choke on
    // proxies, so the posted copy must stay plain.
    updated = clone(next) as FlowEdge;
    return next;
  });
  return updated;
}

export function addEdge(edge: FlowEdge) {
  const exists = flowState.edges.some((e) => e.source === edge.source && e.target === edge.target);
  if (!exists) {
    flowState.edges.push(edge);
  }
}

export function removeEdge(edgeId: string) {
  flowState.edges = flowState.edges.filter((e) => e.id !== edgeId);
}

export function selectNodes(nodeIds: string[]) {
  flowState.selectedNodeIds = nodeIds;
}

/**
 * Clears the `selected` flag React Flow writes onto nodes/edges (via
 * `applyNodeChanges`). Called when the Properties drawer closes so the canvas
 * highlight clears AND clicking the *same* element again is a fresh selection
 * (React Flow re-fires `onSelectionChange`, which reopens the drawer).
 *
 * Only reassigns when something was selected, to avoid a render loop.
 */
export function clearElementSelection() {
  if (flowState.nodes.some((n) => (n as { selected?: boolean }).selected)) {
    flowState.nodes = flowState.nodes.map((n) =>
      (n as { selected?: boolean }).selected ? { ...n, selected: false } : n,
    );
  }
  if (flowState.edges.some((e) => (e as { selected?: boolean }).selected)) {
    flowState.edges = flowState.edges.map((e) =>
      (e as { selected?: boolean }).selected ? { ...e, selected: false } : e,
    );
  }
}

export function setViewport(viewport: Viewport) {
  flowState.viewport = viewport;
}

export function restoreSnapshot(snapshot: {
  nodes: FixedLayoutNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}) {
  flowState.nodes = snapshot.nodes;
  flowState.edges = snapshot.edges;
  flowState.viewport = snapshot.viewport;
}

export function applyNodeChanges(changes: NodeChange[]) {
  flowState.nodes = rfApplyNodeChanges(changes, flowState.nodes) as FixedLayoutNode[];
}

export function applyEdgeChanges(changes: EdgeChange[]) {
  flowState.edges = rfApplyEdgeChanges(changes, flowState.edges) as FlowEdge[];
}

export function resetFlow() {
  flowState.nodes = [];
  flowState.edges = [];
  flowState.viewport = { x: 0, y: 0, zoom: 1 };
  flowState.selectedNodeIds = [];
  flowState.parent = null;
  flowState.pristine = null;
}
