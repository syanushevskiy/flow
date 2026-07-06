import { describe, expect, it } from "vitest";
import {
  contextCellsFromDisplay,
  formatContextCount,
  orderStatusCounts,
  summarizeStatusCounts,
  totalContextCount,
} from "../node-context.utils";
import { asRingStatus, dominantStatus } from "../node-ring.utils";

describe("contextCellsFromDisplay — the declaration gate", () => {
  const display = {
    columns: [{ key: "amount", label: "Amount" }, { key: "counterparty" }],
  };

  it("renders ONLY declared keys — undeclared values never produce a cell", () => {
    const cells = contextCellsFromDisplay(display, {
      amount: "€1,200",
      counterparty: "ACME",
      // Undeclared keys a host might smuggle in — must never render.
      internalNote: "do not show",
      rawPayload: '{"secret":true}',
    });

    expect(cells).toEqual([
      { key: "amount", label: "Amount", value: "€1,200" },
      { key: "counterparty", label: "counterparty", value: "ACME" },
    ]);
    expect(cells.some((c) => c.key === "internalNote" || c.key === "rawPayload")).toBe(false);
  });

  it("keeps declared column order regardless of values order", () => {
    const cells = contextCellsFromDisplay(display, { counterparty: "ACME", amount: "€5" });
    expect(cells.map((c) => c.key)).toEqual(["amount", "counterparty"]);
  });

  it("skips declared columns whose value is absent or not a string", () => {
    const cells = contextCellsFromDisplay(display, { amount: 12, counterparty: undefined });
    expect(cells).toEqual([]);
  });

  it("tolerates malformed display and values (untyped React Flow data)", () => {
    expect(contextCellsFromDisplay(undefined, { a: "1" })).toEqual([]);
    expect(contextCellsFromDisplay(null, null)).toEqual([]);
    expect(contextCellsFromDisplay({ columns: "nope" }, { a: "1" })).toEqual([]);
    expect(contextCellsFromDisplay({ columns: [{ key: "" }, null, 42] }, { a: "1" })).toEqual([]);
    expect(contextCellsFromDisplay(display, "not-an-object")).toEqual([]);
  });
});

describe("orderStatusCounts / summaries", () => {
  const counts = [
    { status: "success", count: 10 },
    { status: "skipped", count: 2 },
    { status: "failed", count: 5 },
    { status: "on-hold", count: 1 },
    { status: "running", count: 3 },
  ];

  it("orders failed → running → success → others (stable host order)", () => {
    expect(orderStatusCounts(counts).map((c) => c.status)).toEqual([
      "failed",
      "running",
      "success",
      "skipped",
      "on-hold",
    ]);
  });

  it("sums totals and formats large counts with separators", () => {
    expect(totalContextCount(counts)).toBe(21);
    expect(formatContextCount(1247)).toBe("1,247");
  });

  it("summarises in display order, dropping zero counts", () => {
    expect(
      summarizeStatusCounts([
        { status: "success", count: 2 },
        { status: "failed", count: 0 },
      ]),
    ).toBe("2 success");
  });
});

describe("dominantStatus — worst-of precedence for the ring", () => {
  it("failed beats running beats success", () => {
    expect(
      dominantStatus([
        { status: "success", count: 10 },
        { status: "running", count: 3 },
        { status: "failed", count: 1 },
      ]),
    ).toBe("failed");
    expect(
      dominantStatus([
        { status: "success", count: 10 },
        { status: "running", count: 3 },
      ]),
    ).toBe("running");
    expect(dominantStatus([{ status: "success", count: 10 }])).toBe("success");
  });

  it("ignores zero counts and non-canonical statuses", () => {
    expect(
      dominantStatus([
        { status: "failed", count: 0 },
        { status: "success", count: 4 },
      ]),
    ).toBe("success");
    expect(dominantStatus([{ status: "skipped", count: 7 }])).toBeNull();
    expect(dominantStatus([])).toBeNull();
    expect(dominantStatus(undefined)).toBeNull();
  });
});

describe("asRingStatus", () => {
  it("narrows only the canonical three", () => {
    expect(asRingStatus("failed")).toBe("failed");
    expect(asRingStatus("running")).toBe("running");
    expect(asRingStatus("success")).toBe("success");
    expect(asRingStatus("Completed")).toBeNull();
    expect(asRingStatus(undefined)).toBeNull();
  });
});
