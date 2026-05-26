import type { FlowNodeAction, FlowNodeBase } from "com.db.tws.xsight.flow.api";

/**
 * Raw `RingStatus` enum values. When `node.status` carries one of these
 * it is the canonical *state* signal — consumed by `deriveProgressWave`
 * to find running anchors and trace the comet path. It is NOT a display
 * label, so it is filtered out of the mirror below: data consumers
 * (which can only see `data.status`, since React Flow only passes
 * `data`) get either a human-meaningful label (e.g. `"completed"`,
 * `"done"`, `"closed"`) or nothing at all, never the raw enum.
 */
const RING_STATUS_VALUES = new Set<string>(["success", "running", "failed"]);

/**
 * Mirrors a node's top-level fields (`title`, `subTitle`, `description`,
 * `status`, `actions`) into its `data` bag so that React Flow node
 * components — which only receive `data` — can render them.
 *
 * `status` follows a special rule: when its value is a raw `RingStatus`
 * (the state-tracking enum read by `deriveProgressWave`), it is *not*
 * mirrored. The renderer reaches its default status-tag label
 * (`"Attempted"` / `"Completed"` / `"Failed"`) via `STATUS_TAGS`
 * instead. Any other string is treated as an explicit human label
 * (e.g. `"completed"`, `"done"`, `"closed"`) and mirrored as-is.
 *
 * Conditional spreads keep undefined fields from clobbering existing
 * `data` keys with the same name.
 */
export function enrichNodeData(
  node: FlowNodeBase & { data: Record<string, unknown>; actions?: FlowNodeAction[] },
): Record<string, unknown> {
  const { title, subTitle, description, status, actions } = node;
  const labelStatus = status !== undefined && !RING_STATUS_VALUES.has(status) ? status : undefined;
  return {
    ...node.data,
    title,
    ...(subTitle !== undefined && { subTitle }),
    ...(description !== undefined && { description }),
    ...(labelStatus !== undefined && { status: labelStatus }),
    ...(actions && { actions }),
  };
}
