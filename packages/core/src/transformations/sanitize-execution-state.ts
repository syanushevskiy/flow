import type {
  ContextRow,
  ExecutionState,
  NodeExecution,
  NodeStatusCount,
} from "com.db.tws.xsight.flow.api";

/**
 * Hard cap on preview rows kept per node. Hosts are asked to send ~5; the
 * cap only guards against a host accidentally shipping the whole population
 * inline (the full list belongs in the host's paginated table).
 */
export const CONTEXT_PREVIEW_HARD_CAP = 10;

interface DroppedNode {
  id: string;
  reason: "unknown node id" | "malformed entry";
}

interface CleanedDetail {
  id: string;
  problems: string[];
}

/**
 * Cleans an {@link ExecutionState} snapshot before it enters the editor.
 * Same posture as `sanitizeFlowData`: drop what is malformed, keep the rest,
 * one `console.warn` summary, never mutate the input.
 *
 *  - **Nodes** — entries whose id is not in `knownNodeIds` are dropped
 *    (stale/foreign snapshot lines; the id-echo on `revision` catches whole
 *    wrong-document snapshots, this catches per-line drift).
 *  - **Counts** — entries with an empty/non-string status or a count that is
 *    not a non-negative finite integer are dropped. Counts are authoritative
 *    over `preview` by contract, so they are never recomputed here.
 *  - **Preview** — rows without a non-empty string `contextId` are dropped;
 *    non-string entries inside `values` are dropped; rows beyond
 *    {@link CONTEXT_PREVIEW_HARD_CAP} are truncated. A preview longer than
 *    `sum(counts)` is flagged (counts win; the rows still render).
 *  - **Focus** — dropped entirely when `contextId` is not a non-empty
 *    string; `traversedEdgeIds` not present in `knownEdgeIds` are filtered
 *    out (the dangling-edge treatment).
 *
 * The declaration gate (`ContextDisplay` columns) is deliberately NOT
 * enforced here — which values render is a render concern, owned by
 * `contextCellsFromDisplay` in components. Sanitize stays structural.
 */
export function sanitizeExecutionState(
  state: ExecutionState,
  knownNodeIds: Iterable<string>,
  knownEdgeIds: Iterable<string>,
): ExecutionState {
  const nodeIds = knownNodeIds instanceof Set ? knownNodeIds : new Set(knownNodeIds);
  const edgeIds = knownEdgeIds instanceof Set ? knownEdgeIds : new Set(knownEdgeIds);

  const droppedNodes: DroppedNode[] = [];
  const cleaned: CleanedDetail[] = [];

  const nodes: Record<string, NodeExecution> = {};
  for (const [id, execution] of Object.entries(state.nodes ?? {})) {
    if (!nodeIds.has(id)) {
      droppedNodes.push({ id, reason: "unknown node id" });
      continue;
    }
    if (!execution || typeof execution !== "object") {
      droppedNodes.push({ id, reason: "malformed entry" });
      continue;
    }
    const problems: string[] = [];
    nodes[id] = sanitizeNodeExecution(execution, problems);
    if (problems.length > 0) cleaned.push({ id, problems });
  }

  const focusProblems: string[] = [];
  const focus = sanitizeFocus(state, edgeIds, focusProblems);
  if (focusProblems.length > 0) cleaned.push({ id: "(focus)", problems: focusProblems });

  warnSummary(droppedNodes, cleaned);
  return { revision: state.revision, nodes, ...(focus ? { focus } : {}) };
}

function sanitizeNodeExecution(execution: NodeExecution, problems: string[]): NodeExecution {
  const out: NodeExecution = {};
  if (typeof execution.status === "string") out.status = execution.status;

  if (execution.counts !== undefined) {
    if (!Array.isArray(execution.counts)) problems.push("counts is not an array");
    const counts = (Array.isArray(execution.counts) ? execution.counts : []).filter(
      (entry): entry is NodeStatusCount => {
        const ok =
          !!entry &&
          typeof entry === "object" &&
          typeof entry.status === "string" &&
          entry.status !== "" &&
          typeof entry.count === "number" &&
          Number.isInteger(entry.count) &&
          entry.count >= 0;
        if (!ok) problems.push("invalid counts entry");
        return ok;
      },
    );
    out.counts = counts;
  }

  if (execution.preview !== undefined) {
    if (!Array.isArray(execution.preview)) problems.push("preview is not an array");
    const rows = (Array.isArray(execution.preview) ? execution.preview : []).flatMap(
      (row): ContextRow[] => {
        if (
          !row ||
          typeof row !== "object" ||
          typeof row.contextId !== "string" ||
          !row.contextId
        ) {
          problems.push("preview row without contextId");
          return [];
        }
        return [sanitizeRow(row, problems)];
      },
    );
    if (rows.length > CONTEXT_PREVIEW_HARD_CAP) {
      problems.push(`preview truncated ${rows.length} → ${CONTEXT_PREVIEW_HARD_CAP}`);
      rows.length = CONTEXT_PREVIEW_HARD_CAP;
    }
    // Counts are authoritative over the full population; a sample larger
    // than the population is a host bug worth surfacing (not fixing).
    if (out.counts !== undefined) {
      const total = out.counts.reduce((sum, c) => sum + c.count, 0);
      if (rows.length > total)
        problems.push(`preview (${rows.length}) exceeds sum(counts) (${total})`);
    }
    out.preview = rows;
  }

  return out;
}

function sanitizeRow(row: ContextRow, problems: string[]): ContextRow {
  const out: ContextRow = { contextId: row.contextId };
  if (typeof row.label === "string") out.label = row.label;
  if (typeof row.status === "string") out.status = row.status;
  if (row.values !== undefined && row.values !== null && typeof row.values === "object") {
    const values: Record<string, string> = {};
    let droppedValues = 0;
    for (const [key, value] of Object.entries(row.values)) {
      if (typeof value === "string") values[key] = value;
      else droppedValues++;
    }
    if (droppedValues > 0) problems.push(`${droppedValues} non-string values entr(ies) dropped`);
    out.values = values;
  }
  return out;
}

function sanitizeFocus(
  state: ExecutionState,
  edgeIds: ReadonlySet<string>,
  problems: string[],
): ExecutionState["focus"] {
  const focus = state.focus;
  if (focus === undefined) return undefined;
  if (
    !focus ||
    typeof focus !== "object" ||
    typeof focus.contextId !== "string" ||
    focus.contextId === ""
  ) {
    problems.push("focus dropped: missing contextId");
    return undefined;
  }
  const declared = Array.isArray(focus.traversedEdgeIds) ? focus.traversedEdgeIds : [];
  const traversedEdgeIds = declared.filter((id) => typeof id === "string" && edgeIds.has(id));
  const droppedEdges = declared.length - traversedEdgeIds.length;
  if (droppedEdges > 0) problems.push(`${droppedEdges} unknown traversedEdgeId(s) dropped`);
  return {
    contextId: focus.contextId,
    label: typeof focus.label === "string" ? focus.label : focus.contextId,
    traversedEdgeIds,
  };
}

/** One `console.warn` summarising everything dropped or repaired. */
function warnSummary(droppedNodes: DroppedNode[], cleaned: CleanedDetail[]): void {
  if (droppedNodes.length === 0 && cleaned.length === 0) return;

  const lines: string[] = [];
  if (droppedNodes.length > 0) {
    const detail = droppedNodes.map((d) => `"${d.id}" (${d.reason})`).join(", ");
    lines.push(`${droppedNodes.length} node entr(ies) dropped: ${detail}`);
  }
  for (const { id, problems } of cleaned) {
    lines.push(`"${id}": ${problems.join("; ")}`);
  }
  console.warn(`[Flow] sanitizeExecutionState:\n  - ${lines.join("\n  - ")}`);
}
