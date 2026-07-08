import type { ContextRow, ExecutionState, NodeStatusCount } from "com.db.tws.xsight.flow.api";
import type { FlowDataExample } from "../types";

/**
 * Settlement fan-out story. A SEPA batch arrives, splits into payments,
 * each is checked for `TRANSACTION_TYPE == DVP`, and routes on: DVP
 * transactions settle, the rest raise a repatriation request. Every
 * processing node runs a LIST and holds its OWN contexts — the records a
 * node produces are unique to that node (payments at the split, txns at
 * the DVP check, settlements at Settle, repatriation cases at the check),
 * matching a pipeline where each step's output is itself a fresh list.
 * Context ids never repeat across nodes.
 *
 * The aggregate timeline is a live snapshot of the whole run and rests
 * MID-FLIGHT: the frontier is at Settle / repatriation, and **Notify is
 * unreached, so it carries no contexts** — a node shows contexts only
 * once records have run through it. Counts thin and re-form step by step.
 *
 * `focusFrames` carries one focused journey per context (every row is
 * clickable, including the single repatriation case). A focused frame
 * lights the definite path into that context's node, marks the node with
 * the context's own status, and dims everything ahead.
 */

const REVISION = "run-2026-07-05@1";

/** Declared preview columns — `internalNote` on pay-8804 is deliberately NOT declared. */
const PAYMENT_COLUMNS = {
  columns: [
    { key: "amount", label: "Amount" },
    { key: "counterparty", label: "Counterparty" },
  ],
};

// ── Per-node context records (unique ids per node) ───────────────────────
// Split → payments, DVP check → transactions, Settle → settlement
// instructions, repatriation check → repatriation cases.

const SPLIT_CONTEXTS: ContextRow[] = [
  {
    contextId: "pay-8801",
    label: "PAY-8801",
    values: { amount: "€1,200.00", counterparty: "Nordwind AG" },
  },
  {
    contextId: "pay-8802",
    label: "PAY-8802",
    values: { amount: "€310.50", counterparty: "Baltic Foods OÜ" },
  },
  {
    contextId: "pay-8803",
    label: "PAY-8803",
    values: { amount: "€88.00", counterparty: "Café Zilber" },
  },
  {
    contextId: "pay-8804",
    label: "PAY-8804",
    values: {
      amount: "€9,999.99",
      counterparty: "ACME GmbH",
      // Undeclared key — the declaration gate must never render it.
      internalNote: "flagged by AML rule 7",
    },
  },
  {
    contextId: "pay-8805",
    label: "PAY-8805",
    values: { amount: "€42.10", counterparty: "Studio Mira" },
  },
];

const DVP_CONTEXTS: ContextRow[] = [
  {
    contextId: "txn-5501",
    label: "TXN-5501",
    values: { amount: "€1,200.00", counterparty: "Nordwind AG" },
  },
  {
    contextId: "txn-5502",
    label: "TXN-5502",
    values: { amount: "€310.50", counterparty: "Baltic Foods OÜ" },
  },
  {
    contextId: "txn-5503",
    label: "TXN-5503",
    values: { amount: "€88.00", counterparty: "Café Zilber" },
  },
  {
    contextId: "txn-5504",
    label: "TXN-5504",
    values: { amount: "€9,999.99", counterparty: "ACME GmbH" },
  },
  {
    contextId: "txn-5505",
    label: "TXN-5505",
    values: { amount: "€42.10", counterparty: "Studio Mira" },
  },
];

const SETTLE_CONTEXTS: ContextRow[] = [
  {
    contextId: "stl-3301",
    label: "STL-3301",
    values: { amount: "€1,200.00", counterparty: "Nordwind AG" },
  },
  {
    contextId: "stl-3302",
    label: "STL-3302",
    values: { amount: "€88.00", counterparty: "Café Zilber" },
  },
  {
    contextId: "stl-3303",
    label: "STL-3303",
    values: { amount: "€42.10", counterparty: "Studio Mira" },
  },
  {
    contextId: "stl-3304",
    label: "STL-3304",
    values: { amount: "€2,750.00", counterparty: "Helios Trading" },
  },
];

const REPAT_CONTEXTS: ContextRow[] = [
  {
    contextId: "rep-9001",
    label: "REP-9001",
    values: { amount: "€9,999.99", counterparty: "ACME GmbH" },
  },
  {
    contextId: "rep-9002",
    label: "REP-9002",
    values: { amount: "€620.00", counterparty: "Vega Logistics" },
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────

/** One preview row: a context tagged with its status AT this node. */
const st = (ctx: ContextRow, status: string): ContextRow => ({ ...ctx, status });

/** Uniform status for a whole list (e.g. all running while a node churns). */
const all = (ctxs: ContextRow[], status: string): ContextRow[] => ctxs.map((c) => st(c, status));

/** Counts derived from preview rows — the wire never stores a redundant total. */
const countsOf = (rows: ContextRow[]): NodeStatusCount[] => {
  const tally = new Map<string, number>();
  for (const r of rows) tally.set(r.status ?? "", (tally.get(r.status ?? "") ?? 0) + 1);
  return [...tally].map(([status, count]) => ({ status, count }));
};

/** A node's aggregate execution slice from its (already ordered) rows. */
const nodeExec = (rows: ContextRow[]) => ({ counts: countsOf(rows), preview: rows });

const frame = (
  nodes: ExecutionState["nodes"],
  focus?: ExecutionState["focus"],
): ExecutionState => ({
  revision: REVISION,
  nodes,
  ...(focus ? { focus } : {}),
});

// Resting-state rows per node (preview convention: running/failed first).
const SPLIT_DONE = all(SPLIT_CONTEXTS, "success");
const DVP_ROWS = [
  st(DVP_CONTEXTS[1], "running"), // txn-5502 still evaluating
  st(DVP_CONTEXTS[0], "success"),
  st(DVP_CONTEXTS[2], "success"),
  st(DVP_CONTEXTS[3], "success"), // txn-5504 → non-DVP → repatriation branch
  st(DVP_CONTEXTS[4], "success"),
];
const SETTLE_ROWS = [
  st(SETTLE_CONTEXTS[3], "failed"), // stl-3304 — a rejected settlement
  st(SETTLE_CONTEXTS[1], "running"),
  st(SETTLE_CONTEXTS[2], "running"),
  st(SETTLE_CONTEXTS[0], "success"),
];
const REPAT_ROWS = [
  st(REPAT_CONTEXTS[1], "failed"), // rep-9002 — repatriation request rejected
  st(REPAT_CONTEXTS[0], "on-hold"),
];

/**
 * A processing stage: the linear path into a node's frontier. Drives both
 * the aggregate resting frame and one focus journey per context.
 */
interface Stage {
  nodeId: string;
  /** Upstream nodes on the path, rendered `success` in a focused journey. */
  path: string[];
  /** Edges traversed from the entry up to (and into) this node. */
  edges: string[];
  /** This node's own resting rows (unique context ids). */
  rows: ContextRow[];
}

const STAGES: Stage[] = [
  {
    nodeId: "split-payments",
    path: ["receive-batch"],
    edges: ["e-receive-split"],
    rows: SPLIT_DONE,
  },
  {
    nodeId: "check-dvp",
    path: ["receive-batch", "split-payments"],
    edges: ["e-receive-split", "e-split-dvp"],
    rows: DVP_ROWS,
  },
  {
    nodeId: "settle",
    path: ["receive-batch", "split-payments", "check-dvp"],
    edges: ["e-receive-split", "e-split-dvp", "e-dvp-settle"],
    rows: SETTLE_ROWS,
  },
  {
    nodeId: "check-repatriation",
    path: ["receive-batch", "split-payments", "check-dvp"],
    edges: ["e-receive-split", "e-split-dvp", "e-dvp-repat"],
    rows: REPAT_ROWS,
  },
];

/** One focused journey per context — path lit behind, node marked, ahead dimmed. */
const focusFrames: ExecutionState[] = STAGES.flatMap((stage) =>
  stage.rows.map((r) =>
    frame(
      {
        ...Object.fromEntries(stage.path.map((n) => [n, { status: "success" }])),
        [stage.nodeId]: { status: r.status },
      },
      {
        contextId: r.contextId,
        label: `${r.label} · ${r.values?.counterparty}`,
        traversedEdgeIds: stage.edges,
      },
    ),
  ),
);

export const multiContextFanOut: FlowDataExample = {
  name: "Multi Context Fan-Out",
  description:
    "A SEPA batch fans out into payments; each is checked for TRANSACTION_TYPE == DVP and routes " +
    "on — DVP settles, the rest raise a repatriation request. Every processing node holds its " +
    "OWN contexts (payments, transactions, settlements, repatriation cases — ids never repeat " +
    "across nodes). Use the Execution replay controls (Play/Step/Reset): chips appear on a step " +
    "only once records run through it (Notify, past the frontier, stays bare), click a chip to " +
    "preview, then click ANY context to focus its journey. The last frame feeds bad data to the " +
    "sanitizer on purpose — check the console.",
  revision: REVISION,
  data: {
    nodes: [
      { id: "receive-batch", type: "initiation", title: "Receive Batch", subTitle: "SEPA inbound" },
      {
        id: "split-payments",
        type: "regular",
        title: "Split Payments",
        subTitle: "fan-out",
        description: "Returns the list of payments; each continues independently.",
        contextDisplay: PAYMENT_COLUMNS,
      },
      {
        id: "check-dvp",
        type: "regular",
        title: "TRANSACTION_TYPE == DVP",
        subTitle: "routing check",
        contextDisplay: PAYMENT_COLUMNS,
      },
      {
        id: "settle",
        type: "regular",
        title: "Settle",
        subTitle: "booking",
        contextDisplay: PAYMENT_COLUMNS,
      },
      {
        id: "check-repatriation",
        type: "regular",
        title: "REPATRIATION REQUEST CREATED",
        subTitle: "non-DVP branch",
        contextDisplay: PAYMENT_COLUMNS,
      },
      { id: "notify", type: "ending", title: "Notify", subTitle: "webhooks" },
    ],
    edges: [
      { id: "e-receive-split", source: "receive-batch", target: "split-payments" },
      { id: "e-split-dvp", source: "split-payments", target: "check-dvp" },
      { id: "e-dvp-settle", source: "check-dvp", target: "settle", label: "DVP" },
      { id: "e-dvp-repat", source: "check-dvp", target: "check-repatriation", label: "non-DVP" },
      { id: "e-settle-notify", source: "settle", target: "notify" },
      { id: "e-repat-notify", source: "check-repatriation", target: "notify" },
    ],
  },
  // A node appears in an aggregate frame ONLY after records have run
  // through it — nodes ahead of the frontier are absent (no chip).
  executionFrames: [
    // 0 — batch received; the split is fanning it out. Nothing downstream.
    frame({
      "receive-batch": { status: "success" },
      "split-payments": nodeExec(all(SPLIT_CONTEXTS, "running")),
    }),
    // 1 — split done; the DVP check is evaluating its transactions.
    frame({
      "receive-batch": { status: "success" },
      "split-payments": nodeExec(SPLIT_DONE),
      "check-dvp": nodeExec(all(DVP_CONTEXTS, "running")),
    }),
    // 2 — resting state (mid-flight): DVP routed, settlements booking,
    //     one repatriation case on hold. **Notify unreached → no contexts.**
    frame({
      "receive-batch": { status: "success" },
      "split-payments": nodeExec(SPLIT_DONE),
      "check-dvp": nodeExec(DVP_ROWS),
      settle: nodeExec(SETTLE_ROWS),
      "check-repatriation": nodeExec(REPAT_ROWS),
      // notify: intentionally absent — unreached, therefore no contexts.
    }),
    // 3 — deliberately BAD frame: everything invalid is dropped by
    //     sanitizeExecutionState with one console warning; valid parts
    //     still render. Kept last so replaying ends on the bad-data demo.
    frame({
      ghost: { status: "running" }, // unknown node id → dropped
      "split-payments": {
        counts: [
          { status: "success", count: 1 }, // sum(counts)=1 < preview length → flagged
          { status: "", count: 2 }, // empty status → dropped
          { status: "failed", count: -3 }, // negative → dropped
        ],
        preview: [
          SPLIT_CONTEXTS[0],
          { label: "no context id" } as unknown as ContextRow, // no contextId → dropped
          SPLIT_CONTEXTS[1],
        ],
      },
      "check-dvp": { counts: [{ status: "running", count: 2.5 }] }, // non-integer → dropped
    }),
  ],
  focusFrames,
};
