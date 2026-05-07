import type { FlowNodeAction, FlowNodeBase } from "com.db.tws.xsight.flow.api";

/**
 * Mirrors a node's top-level fields (title, subTitle, description, status,
 * actions) into its `data` bag so that React Flow node components — which
 * only receive `data` — can render them.
 *
 * Conditional spreads keep undefined fields from clobbering existing
 * `data` keys with the same name.
 */
export function enrichNodeData(
  node: FlowNodeBase & { data: Record<string, unknown>; actions?: FlowNodeAction[] },
): Record<string, unknown> {
  const { title, subTitle, description, status, actions } = node;
  return {
    ...node.data,
    title,
    ...(subTitle !== undefined && { subTitle }),
    ...(description !== undefined && { description }),
    ...(status !== undefined && { status }),
    ...(actions && { actions }),
  };
}
