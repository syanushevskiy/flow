import type { FlowData } from "com.db.tws.xsight.flow.api";

/** Node `type` substituted when a node's declared type is empty or unknown. */
export const FALLBACK_NODE_TYPE = "regular";

type MissingEndpoint = "source" | "target";

interface RetypedNode {
  id: string;
  /** The original (empty or unknown) type that was replaced. */
  from: string;
}

interface DroppedEdge {
  id: string;
  /** Which endpoint(s) the edge was missing. */
  missing: MissingEndpoint[];
}

/**
 * Cleans a {@link FlowData} payload before it enters the editor:
 *
 *  - **Nodes** — any node whose `type` is empty or not in `knownNodeTypes`
 *    is reset to {@link FALLBACK_NODE_TYPE} (`"regular"`).
 *  - **Edges** — any edge missing a `source` or a `target` is removed. (A
 *    *dangling* edge — one whose endpoints reference a node that does not
 *    exist — is a separate concern handled by `pruneDanglingEdges`.)
 *
 * Emits a single `console.warn` summarising every node that was retyped and
 * every edge that was dropped (with the reason), so bad host data is visible
 * without breaking the render. When nothing is wrong, no warning is emitted.
 * Returns a new `FlowData`; the input is never mutated.
 *
 * `knownNodeTypes` is supplied by the caller (the editor passes its node-type
 * registry) so this stays decoupled from the React renderer set.
 */
export function sanitizeFlowData(data: FlowData, knownNodeTypes: Iterable<string>): FlowData {
  const known = knownNodeTypes instanceof Set ? knownNodeTypes : new Set(knownNodeTypes);

  const retyped: RetypedNode[] = [];
  const nodes = data.nodes.map((node) => {
    if (typeof node.type === "string" && node.type !== "" && known.has(node.type)) return node;
    retyped.push({ id: node.id, from: typeof node.type === "string" ? node.type : "" });
    return { ...node, type: FALLBACK_NODE_TYPE };
  });

  const dropped: DroppedEdge[] = [];
  const edges = data.edges.filter((edge) => {
    const missing: MissingEndpoint[] = [];
    if (!edge.source) missing.push("source");
    if (!edge.target) missing.push("target");
    if (missing.length > 0) {
      dropped.push({ id: edge.id, missing });
      return false;
    }
    return true;
  });

  warnSanitizeSummary(retyped, dropped);
  return { ...data, nodes, edges };
}

/** One `console.warn` summarising the retyped nodes and dropped edges. */
function warnSanitizeSummary(retyped: RetypedNode[], dropped: DroppedEdge[]): void {
  if (retyped.length === 0 && dropped.length === 0) return;

  const lines: string[] = [];
  if (retyped.length > 0) {
    const detail = retyped
      .map((r) => `"${r.id}" (was ${r.from === "" ? "empty" : `"${r.from}"`})`)
      .join(", ");
    lines.push(
      `${retyped.length} node(s) had an empty or unknown type and were reset to ` +
        `"${FALLBACK_NODE_TYPE}": ${detail}`,
    );
  }
  if (dropped.length > 0) {
    const detail = dropped.map((d) => `"${d.id}" (missing ${d.missing.join(" and ")})`).join(", ");
    lines.push(`${dropped.length} edge(s) were removed for a missing endpoint: ${detail}`);
  }
  console.warn(`[Flow] sanitizeFlowData:\n  - ${lines.join("\n  - ")}`);
}
