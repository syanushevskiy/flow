import type {
  ContextDisplay,
  FlowNodeAction,
  FlowNodeBase,
  NodeExecution,
  NodeForm,
} from "com.db.tws.xsight.flow.api";

/**
 * Raw `RingStatus` enum values. When `node.status` carries one of these it
 * is the canonical *state* signal (consumed by the status ring + status
 * tag), not a display label — so it is filtered out of the render-time
 * `status` label below.
 */
const RING_STATUS_VALUES = new Set<string>(["success", "running", "failed"]);

/**
 * The render-time `data` bag React Flow hands to node components. Built from
 * a node's top-level display fields plus its `form` (the appendix source).
 *
 * The host's free-form `node.data` is intentionally **excluded** — it is
 * reserved for future use and never rendered. Display fields come only from
 * the node's own top-level properties.
 */
export interface NodeRenderData {
  title: string;
  subTitle?: string;
  description?: string;
  /** Raw node status (e.g. `"running"`). Subflow nodes derive their ring from it. */
  status?: string;
  /**
   * Human status *label*. Raw `RingStatus` enums (`success`/`running`/
   * `failed`) are filtered out — the ring and status tag render those — so
   * only an explicit human label (e.g. `"completed"`) passes through.
   */
  statusLabel?: string;
  type: string;
  actions?: FlowNodeAction[];
  form?: NodeForm;
  /** Subflow navigation id, from the node's top-level `subflowId`. */
  subflowId?: string;
  /** Authored context-preview column declaration, from the node's top level. */
  contextDisplay?: ContextDisplay;
  /**
   * Live execution overlay slice for this node. Injected by the EDITOR
   * (from its execution store) after this projection runs — never set by
   * {@link toNodeRenderData}, because execution state is not part of the
   * document.
   */
  execution?: NodeExecution;
  /**
   * True when a focused context did not reach this node. Injected by the
   * editor alongside `execution`; renders as `data-dimmed` on the node.
   */
  dimmed?: boolean;
}

/**
 * Projects a domain node onto the render bag React Flow hands node components
 * as `node.data`. Note: this output IS React Flow's `data`, distinct from the
 * domain `node.data` (which this projection never reads).
 *
 * Replaces the former `enrichNodeData` mirror: display fields come from the
 * node's own top-level properties and the appendix from `form`; the host's
 * free-form `data` is not rendered at all.
 */
export function toNodeRenderData(node: FlowNodeBase): NodeRenderData {
  const statusLabel =
    node.status !== undefined && !RING_STATUS_VALUES.has(node.status) ? node.status : undefined;
  return {
    title: node.title,
    subTitle: node.subTitle,
    description: node.description,
    status: node.status,
    statusLabel,
    type: node.type,
    actions: node.actions,
    form: node.form,
    // Omit the key unless it's a usable id — a subflow node can't navigate to "".
    ...(node.subflowId ? { subflowId: node.subflowId } : {}),
    ...(node.contextDisplay ? { contextDisplay: node.contextDisplay } : {}),
  };
}
