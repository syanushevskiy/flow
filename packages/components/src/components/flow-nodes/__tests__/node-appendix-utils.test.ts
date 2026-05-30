import { describe, expect, it } from "vitest";
import {
  extractAppendixEntries,
  isAppendixEntry,
  estimateAppendixHeight,
  estimateAppendixWidth,
  computeAppendixHeights,
  computeAppendixBounds,
  APPENDIX_MAX_WIDTH_MULTIPLIER,
  type AppendixEntry,
} from "../node-appendix.utils";

describe("isAppendixEntry", () => {
  it("matches a full {label, value, type:'text'} object", () => {
    expect(isAppendixEntry({ label: "Action ID", value: "x", type: "text" })).toBe(true);
  });

  it("matches a full {label, value, type:'pre'} object", () => {
    expect(isAppendixEntry({ label: "SQL", value: "SELECT 1", type: "pre" })).toBe(true);
  });

  it("matches a full {label, value, type:'sql'} object", () => {
    expect(isAppendixEntry({ label: "SQL", value: "SELECT 1", type: "sql" })).toBe(true);
  });

  it("rejects null / undefined / non-objects", () => {
    expect(isAppendixEntry(null)).toBe(false);
    expect(isAppendixEntry(undefined)).toBe(false);
    expect(isAppendixEntry("string")).toBe(false);
    expect(isAppendixEntry(42)).toBe(false);
  });

  it("rejects partial shape (missing label)", () => {
    expect(isAppendixEntry({ value: "x", type: "text" })).toBe(false);
  });

  it("rejects unknown type values", () => {
    expect(isAppendixEntry({ label: "x", value: "y", type: "html" })).toBe(false);
  });

  it("rejects non-string label/value", () => {
    expect(isAppendixEntry({ label: 1, value: "y", type: "text" })).toBe(false);
    expect(isAppendixEntry({ label: "x", value: 2, type: "text" })).toBe(false);
  });
});

describe("extractAppendixEntries", () => {
  it("returns empty for null/undefined/non-object", () => {
    expect(extractAppendixEntries(null)).toEqual([]);
    expect(extractAppendixEntries(undefined)).toEqual([]);
    expect(extractAppendixEntries("data")).toEqual([]);
  });

  it("walks an object and collects only matching entries", () => {
    const data = {
      sql: { label: "SQL", value: "SELECT 1", type: "pre" } as AppendixEntry,
      id: { label: "ID", value: "x", type: "text" } as AppendixEntry,
      action: "auth_check", // not an entry
      ringWaveData: { foo: 1 }, // not an entry
    };
    const out = extractAppendixEntries(data);
    expect(out).toHaveLength(2);
    expect(out[0].label).toBe("SQL");
    expect(out[1].label).toBe("ID");
  });

  it("preserves declaration order", () => {
    const data = {
      a: { label: "A", value: "1", type: "text" } as AppendixEntry,
      b: { label: "B", value: "2", type: "text" } as AppendixEntry,
      c: { label: "C", value: "3", type: "pre" } as AppendixEntry,
    };
    expect(extractAppendixEntries(data).map((e) => e.label)).toEqual(["A", "B", "C"]);
  });

  it("returns empty when no fields match", () => {
    expect(extractAppendixEntries({ a: 1, b: "x", c: { foo: 2 } })).toEqual([]);
  });
});

describe("estimateAppendixHeight", () => {
  it("returns 0 for empty entries", () => {
    expect(estimateAppendixHeight([])).toBe(0);
  });

  it("returns a positive height for a single text row", () => {
    const h = estimateAppendixHeight([{ label: "ID", value: "x", type: "text" }]);
    expect(h).toBeGreaterThan(0);
  });

  it("text rows have a fixed height per row, independent of value length", () => {
    const a = estimateAppendixHeight([{ label: "A", value: "short", type: "text" }]);
    const b = estimateAppendixHeight([
      { label: "A", value: "a much longer value that wraps somewhere", type: "text" },
    ]);
    expect(a).toBe(b);
  });

  it("pre rows scale with the number of newlines", () => {
    const oneLine = estimateAppendixHeight([{ label: "SQL", value: "SELECT 1", type: "pre" }]);
    const threeLines = estimateAppendixHeight([
      { label: "SQL", value: "SELECT 1\nFROM t\nWHERE x", type: "pre" },
    ]);
    expect(threeLines).toBeGreaterThan(oneLine);
  });

  it("sql rows have the same height as pre rows with identical content", () => {
    const value = "SELECT 1\nFROM t\nWHERE x";
    const pre = estimateAppendixHeight([{ label: "SQL", value, type: "pre" }]);
    const sql = estimateAppendixHeight([{ label: "SQL", value, type: "sql" }]);
    expect(sql).toBe(pre);
  });

  it("totals additively across multiple entries", () => {
    const one = estimateAppendixHeight([{ label: "A", value: "x", type: "text" }]);
    const two = estimateAppendixHeight([
      { label: "A", value: "x", type: "text" },
      { label: "B", value: "y", type: "text" },
    ]);
    expect(two).toBeGreaterThan(one);
  });

  it("strictly positive for any non-empty input (so ELK reserves space)", () => {
    expect(estimateAppendixHeight([{ label: "L", value: "v", type: "text" }])).toBeGreaterThan(0);
    expect(estimateAppendixHeight([{ label: "L", value: "", type: "pre" }])).toBeGreaterThan(0);
  });
});

describe("computeAppendixHeights (pre-reserved layout policy)", () => {
  it("returns empty map for empty input", () => {
    expect(computeAppendixHeights([]).size).toBe(0);
  });

  it("omits nodes that have no appendix entries", () => {
    const heights = computeAppendixHeights([
      { id: "a", data: {} },
      { id: "b", data: { action: "x" } },
    ]);
    expect(heights.size).toBe(0);
  });

  it("includes only nodes whose data has at least one entry", () => {
    const heights = computeAppendixHeights([
      { id: "a", data: { foo: "bar" } }, // no entries
      {
        id: "b",
        data: { id: { label: "ID", value: "x", type: "text" } as AppendixEntry },
      },
      {
        id: "c",
        data: { sql: { label: "SQL", value: "SELECT 1\nFROM t", type: "pre" } as AppendixEntry },
      },
    ]);
    expect(heights.has("a")).toBe(false);
    expect(heights.get("b")).toBeGreaterThan(0);
    expect(heights.get("c")).toBeGreaterThan(0);
    // Pre row with newlines must reserve more than a single text row.
    expect(heights.get("c")).toBeGreaterThan(heights.get("b") ?? 0);
  });

  it("is purely a function of the node set (no toggle / visibility input)", () => {
    const nodes = [
      {
        id: "a",
        data: { id: { label: "ID", value: "x", type: "text" } as AppendixEntry },
      },
    ];
    const a = computeAppendixHeights(nodes);
    const b = computeAppendixHeights(nodes);
    expect(a).toEqual(b);
  });
});

describe("estimateAppendixWidth (vertical-layout content sizing)", () => {
  const nodeWidth = 200;

  it("returns 0 for no entries", () => {
    expect(estimateAppendixWidth([], nodeWidth)).toBe(0);
  });

  it("floors at nodeWidth for narrow content", () => {
    const narrow: AppendixEntry = { label: "ID", value: "x", type: "text" };
    expect(estimateAppendixWidth([narrow], nodeWidth)).toBe(nodeWidth);
  });

  it("grows above nodeWidth when a pre/sql line is wide", () => {
    const wide: AppendixEntry = {
      label: "SQL",
      value: "SELECT col_a, col_b, col_c FROM some_long_table WHERE flag = true",
      type: "sql",
    };
    const w = estimateAppendixWidth([wide], nodeWidth);
    expect(w).toBeGreaterThan(nodeWidth);
    expect(w).toBeLessThanOrEqual(nodeWidth * APPENDIX_MAX_WIDTH_MULTIPLIER);
  });

  it("caps at 3× nodeWidth for very wide content", () => {
    const huge: AppendixEntry = { label: "SQL", value: "x".repeat(500), type: "pre" };
    expect(estimateAppendixWidth([huge], nodeWidth)).toBe(
      nodeWidth * APPENDIX_MAX_WIDTH_MULTIPLIER,
    );
  });

  it("measures the longest line of a multi-line pre block, not the total length", () => {
    const shortLines: AppendixEntry = {
      label: "PRE",
      value: "a\n".repeat(40) + "a",
      type: "pre",
    };
    // Many short lines → still narrow (floored at nodeWidth), despite a
    // large total character count.
    expect(estimateAppendixWidth([shortLines], nodeWidth)).toBe(nodeWidth);
  });

  it("text wraps at spaces, so width tracks the longest word, not the sentence", () => {
    const sentence: AppendixEntry = {
      label: "NOTE",
      value: "lots of fairly short words that individually fit just fine here",
      type: "text",
    };
    expect(estimateAppendixWidth([sentence], nodeWidth)).toBe(nodeWidth);
  });
});

describe("computeAppendixBounds (axis-aware)", () => {
  const nodeWidth = 200;
  const nodeHeight = 80;
  const sql10: AppendixEntry = {
    label: "SQL",
    value: "L1\nL2\nL3\nL4\nL5\nL6\nL7\nL8\nL9\nL10",
    type: "pre",
  };
  const shortText: AppendixEntry = { label: "ID", value: "x", type: "text" };
  const nodesWithMixed = [
    { id: "a", data: { sql: sql10 } }, // tall appendix
    { id: "b", data: { id: shortText } }, // short appendix
    { id: "c", data: {} }, // no appendix
  ];

  it("horizontal: inflates HEIGHT only (appendix below node)", () => {
    const { widthOverrides, heightOverrides } = computeAppendixBounds({
      nodes: nodesWithMixed,
      direction: "horizontal",
      nodeWidth,
      nodeHeight,
    });
    expect(widthOverrides.size).toBe(0);
    expect(heightOverrides.get("a")).toBeGreaterThan(0);
    expect(heightOverrides.get("b")).toBeGreaterThan(0);
    expect(heightOverrides.has("c")).toBe(false);
  });

  it("vertical: inflates WIDTH for every entry-bearing node (appendix on the right)", () => {
    const { widthOverrides } = computeAppendixBounds({
      nodes: nodesWithMixed,
      direction: "vertical",
      nodeWidth,
      nodeHeight,
    });
    // Both entry-bearing nodes get a width inflation regardless of appendix size.
    expect(widthOverrides.get("a")).toBeGreaterThanOrEqual(nodeWidth);
    expect(widthOverrides.get("b")).toBeGreaterThanOrEqual(nodeWidth);
    expect(widthOverrides.has("c")).toBe(false);
  });

  it("vertical: reserves the overhang as a bottom MARGIN (not height) so the port stays on the body edge", () => {
    const { heightOverrides, margins } = computeAppendixBounds({
      nodes: nodesWithMixed,
      direction: "vertical",
      nodeWidth,
      nodeHeight,
    });
    // Tall (10-line pre) appendix exceeds nodeHeight=80 → overhang reserved
    // as a bottom margin, NOT a height inflation (which would push the SOUTH
    // port into the box interior).
    expect(margins.get("a")?.bottom).toBeGreaterThan(0);
    expect(heightOverrides.has("a")).toBe(false);
    // Short single-line text appendix is shorter than the node → no overhang.
    expect(margins.has("b")).toBe(false);
    expect(margins.has("c")).toBe(false);
  });

  it("vertical width inflation = nodeWidth + default sideGap (RING_CLEARANCE_PX = 24)", () => {
    const { widthOverrides } = computeAppendixBounds({
      nodes: [{ id: "a", data: { id: shortText } }],
      direction: "vertical",
      nodeWidth: 200,
      nodeHeight: 80,
    });
    expect(widthOverrides.get("a")).toBe(224);
  });

  it("vertical: wide pre/sql content reserves more width, capped at 3× + sideGap", () => {
    const wideSql: AppendixEntry = {
      label: "SQL",
      value: "SELECT a, b, c, d, e, f, g FROM very_wide_table WHERE x = 1 AND y = 2",
      type: "sql",
    };
    const huge: AppendixEntry = { label: "PRE", value: "z".repeat(500), type: "pre" };
    const { widthOverrides } = computeAppendixBounds({
      nodes: [
        { id: "wide", data: { sql: wideSql } },
        { id: "huge", data: { pre: huge } },
        { id: "narrow", data: { id: shortText } },
      ],
      direction: "vertical",
      nodeWidth,
      nodeHeight,
    });
    // Wide content exceeds the old fixed nodeWidth reservation…
    expect(widthOverrides.get("wide")!).toBeGreaterThan(nodeWidth + 24);
    // …but never beyond 3× nodeWidth + the gap.
    expect(widthOverrides.get("huge")).toBe(nodeWidth * 3 + 24);
    // Narrow content is unchanged from the legacy nodeWidth + gap.
    expect(widthOverrides.get("narrow")).toBe(nodeWidth + 24);
  });

  it("horizontal height inflation = appendixHeight + sideGap (clears the outer ring)", () => {
    const { heightOverrides } = computeAppendixBounds({
      nodes: [{ id: "a", data: { id: shortText } }],
      direction: "horizontal",
      nodeWidth: 200,
      nodeHeight: 80,
    });
    const raw = estimateAppendixHeight([shortText]);
    expect(heightOverrides.get("a")).toBe(raw + 24);
  });

  it("sideGapPx parameter is honoured", () => {
    const { widthOverrides } = computeAppendixBounds({
      nodes: [{ id: "a", data: { id: shortText } }],
      direction: "vertical",
      nodeWidth: 200,
      nodeHeight: 80,
      sideGapPx: 24,
    });
    expect(widthOverrides.get("a")).toBe(224);
  });

  it("empty input returns empty maps", () => {
    const b = computeAppendixBounds({
      nodes: [],
      direction: "vertical",
      nodeWidth,
      nodeHeight,
    });
    expect(b.widthOverrides.size).toBe(0);
    expect(b.heightOverrides.size).toBe(0);
    expect(b.margins.size).toBe(0);
  });
});
