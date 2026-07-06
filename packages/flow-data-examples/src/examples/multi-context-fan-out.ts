import type { ContextRow, ExecutionState } from "com.db.tws.xsight.flow.api";
import type { FlowDataExample } from "../types";

/**
 * The payments fan-out story: one batch arrives, the split step fans it
 * out into five execution contexts (payments), and each payment traverses
 * the rest of the flow on its own — with its own per-node status and, for
 * the failed one, a different route (the manual-review branch).
 *
 * `executionFrames` is a deterministic timeline of complete
 * `ExecutionState` snapshots (snapshot-replace: each frame is the whole
 * truth). The playground's execution replayer steps through them; frame 5
 * answers a `CONTEXT_SELECTED` for payment `p-4`; the LAST frame is
 * deliberately malformed to exercise `sanitizeExecutionState` visibly
 * (watch the console: unknown node id, empty status, negative count, a
 * row without contextId, an unknown traversed edge — all dropped with one
 * warning, everything valid still renders).
 */

const REVISION = "run-2026-07-05@1";

/** Declared preview columns — `internalNote` below is deliberately NOT declared. */
const PAYMENT_COLUMNS = {
  columns: [
    { key: "amount", label: "Amount" },
    { key: "counterparty", label: "Counterparty" },
  ],
};

const PAYMENTS: ContextRow[] = [
  {
    contextId: "p-1",
    label: "Payment #1",
    values: { amount: "€1,200.00", counterparty: "Nordwind AG" },
  },
  {
    contextId: "p-2",
    label: "Payment #2",
    values: { amount: "€310.50", counterparty: "Baltic Foods OÜ" },
  },
  {
    contextId: "p-3",
    label: "Payment #3",
    values: { amount: "€88.00", counterparty: "Café Zilber" },
  },
  {
    contextId: "p-4",
    label: "Payment #4",
    values: {
      amount: "€9,999.99",
      counterparty: "ACME GmbH",
      // Undeclared key — the declaration gate must never render it.
      internalNote: "flagged by AML rule 7",
    },
  },
  {
    contextId: "p-5",
    label: "Payment #5",
    values: { amount: "€42.10", counterparty: "Studio Mira" },
  },
];

const withStatus = (rows: ContextRow[], status: (row: ContextRow) => string): ContextRow[] =>
  rows.map((row) => ({ ...row, status: status(row) }));

const frame = (
  nodes: ExecutionState["nodes"],
  focus?: ExecutionState["focus"],
): ExecutionState => ({
  revision: REVISION,
  nodes,
  ...(focus ? { focus } : {}),
});

export const multiContextFanOut: FlowDataExample = {
  name: "Multi Context Fan-Out",
  description:
    "A payment batch fans out into 5 execution contexts. Use the Execution replay controls " +
    "(Play/Step/Reset) to stream the run: aggregate count chips per step, click a chip to " +
    "preview the payments, click a payment to focus its journey (untaken routes dim), and the " +
    "final frame feeds bad data to the sanitizer on purpose — check the console.",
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
        id: "validate",
        type: "regular",
        title: "Validate",
        subTitle: "AML + schema",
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
        id: "manual-review",
        type: "regular",
        title: "Manual Review",
        subTitle: "ops queue",
        contextDisplay: PAYMENT_COLUMNS,
      },
      { id: "notify", type: "ending", title: "Notify", subTitle: "webhooks" },
    ],
    edges: [
      { id: "e-receive-split", source: "receive-batch", target: "split-payments" },
      { id: "e-split-validate", source: "split-payments", target: "validate" },
      { id: "e-validate-settle", source: "validate", target: "settle", label: "valid" },
      { id: "e-validate-review", source: "validate", target: "manual-review", label: "flagged" },
      { id: "e-settle-notify", source: "settle", target: "notify" },
      { id: "e-review-notify", source: "manual-review", target: "notify" },
    ],
  },
  executionFrames: [
    // 0 — the batch landed; the split is chewing through it.
    frame({
      "receive-batch": { status: "success" },
      "split-payments": {
        counts: [{ status: "running", count: 5 }],
        preview: withStatus(PAYMENTS, () => "running"),
      },
    }),
    // 1 — split done; validation underway.
    frame({
      "receive-batch": { status: "success" },
      "split-payments": {
        counts: [{ status: "success", count: 5 }],
        preview: withStatus(PAYMENTS, () => "success"),
      },
      validate: {
        counts: [
          { status: "success", count: 2 },
          { status: "running", count: 3 },
        ],
        preview: withStatus(PAYMENTS, (row) =>
          row.contextId === "p-1" || row.contextId === "p-2" ? "success" : "running",
        ),
      },
    }),
    // 2 — validation finished: p-4 flagged; settlement running for the rest.
    frame({
      "receive-batch": { status: "success" },
      "split-payments": {
        counts: [{ status: "success", count: 5 }],
        preview: withStatus(PAYMENTS, () => "success"),
      },
      validate: {
        counts: [
          { status: "failed", count: 1 },
          { status: "success", count: 4 },
        ],
        // Failures first — the preview convention the chip mirrors.
        preview: withStatus(
          [PAYMENTS[3], PAYMENTS[0], PAYMENTS[1], PAYMENTS[2], PAYMENTS[4]],
          (row) => (row.contextId === "p-4" ? "failed" : "success"),
        ),
      },
      settle: {
        counts: [
          { status: "running", count: 2 },
          { status: "success", count: 2 },
        ],
      },
      "manual-review": { counts: [{ status: "running", count: 1 }] },
    }),
    // 3 — the run settles: 4 booked, p-4 parked on a NON-canonical status
    //     ("on-hold" renders muted in the chip and never drives a ring).
    frame({
      "receive-batch": { status: "success" },
      "split-payments": {
        counts: [{ status: "success", count: 5 }],
        preview: withStatus(PAYMENTS, () => "success"),
      },
      validate: {
        counts: [
          { status: "failed", count: 1 },
          { status: "success", count: 4 },
        ],
        preview: withStatus(
          [PAYMENTS[3], PAYMENTS[0], PAYMENTS[1], PAYMENTS[2], PAYMENTS[4]],
          (row) => (row.contextId === "p-4" ? "failed" : "success"),
        ),
      },
      settle: { counts: [{ status: "success", count: 4 }] },
      "manual-review": {
        counts: [{ status: "on-hold", count: 1 }],
        preview: [{ ...PAYMENTS[3], status: "on-hold" }],
      },
      notify: { counts: [{ status: "success", count: 4 }] },
    }),
    // 4 — focused frame: payment p-4's journey. Sent by the replayer in
    //     answer to CONTEXT_SELECTED { contextId: "p-4" }. `settle` and
    //     its edges are absent → the editor dims that route.
    frame(
      {
        "receive-batch": { status: "success" },
        "split-payments": { status: "success" },
        validate: { status: "failed" },
        "manual-review": { status: "on-hold" },
      },
      {
        contextId: "p-4",
        label: "Payment #4 · ACME GmbH",
        traversedEdgeIds: ["e-receive-split", "e-split-validate", "e-validate-review"],
      },
    ),
    // 5 — deliberately BAD frame: everything invalid here is dropped by
    //     sanitizeExecutionState with one console warning; the valid parts
    //     still render. Kept last so replaying the story ends on the
    //     bad-data demonstration.
    frame({
      ghost: { status: "running" }, // unknown node id → dropped
      "split-payments": {
        counts: [
          { status: "success", count: 1 }, // sum(counts)=1 < preview length → flagged
          { status: "", count: 2 }, // empty status → dropped
          { status: "failed", count: -3 }, // negative → dropped
        ],
        preview: [
          PAYMENTS[0],
          { label: "no context id" } as unknown as ContextRow, // no contextId → dropped
          PAYMENTS[1],
        ],
      },
      validate: { counts: [{ status: "running", count: 2.5 }] }, // non-integer → dropped
    }),
  ],
};
