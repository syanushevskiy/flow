import { describe, expect, it } from "vitest";
import {
  appendixEntriesFromForm,
  estimateAppendixHeight,
  estimateAppendixWidth,
  computeAppendixHeights,
  computeAppendixBounds,
  APPENDIX_MAX_WIDTH_MULTIPLIER,
  type AppendixEntry,
} from "../node-appendix.utils";

/**
 * Builds a node `form` from appendix-style entries — the inverse of what the
 * examples author. Mirrors the data→rjsf mapping so the layout helpers (which
 * now read `node.form`) can be exercised with concise fixtures.
 */
function formOf(entries: Record<string, AppendixEntry>) {
  const properties: Record<string, unknown> = {};
  const uiSchema: Record<string, unknown> = {};
  for (const [key, e] of Object.entries(entries)) {
    properties[key] = { type: "string", title: e.label, default: e.value };
    if (e.type === "pre") uiSchema[key] = { "ui:widget": "textarea" };
    else if (e.type === "sql")
      uiSchema[key] = { "ui:widget": "textarea", "ui:options": { language: "sql" } };
  }
  return { schema: { type: "object", properties }, uiSchema };
}

describe("appendixEntriesFromForm", () => {
  it("returns empty for missing/invalid form or no properties", () => {
    expect(appendixEntriesFromForm(undefined)).toEqual([]);
    expect(appendixEntriesFromForm(null)).toEqual([]);
    expect(appendixEntriesFromForm({})).toEqual([]);
    expect(appendixEntriesFromForm({ schema: {} })).toEqual([]);
  });

  it("derives label/value/type from schema + uiSchema, preserving order", () => {
    const form = formOf({
      id: { label: "ID", value: "x", type: "text" },
      notes: { label: "Notes", value: "line1\nline2", type: "pre" },
      q: { label: "Query", value: "SELECT 1", type: "sql" },
    });
    expect(appendixEntriesFromForm(form)).toEqual([
      { label: "ID", value: "x", type: "text" },
      { label: "Notes", value: "line1\nline2", type: "pre" },
      { label: "Query", value: "SELECT 1", type: "sql" },
    ]);
  });

  it("falls back to the property key when title is absent", () => {
    const form = {
      schema: { type: "object", properties: { foo: { type: "string", default: "v" } } },
    };
    expect(appendixEntriesFromForm(form)).toEqual([{ label: "foo", value: "v", type: "text" }]);
  });

  it("uses an empty string when default is absent", () => {
    const form = {
      schema: { type: "object", properties: { foo: { type: "string", title: "Foo" } } },
    };
    expect(appendixEntriesFromForm(form)).toEqual([{ label: "Foo", value: "", type: "text" }]);
  });

  it("uses an empty string for an explicit null default", () => {
    const form = { schema: { properties: { foo: { title: "Foo", default: null } } } };
    expect(appendixEntriesFromForm(form)).toEqual([{ label: "Foo", value: "", type: "text" }]);
  });

  it("coerces non-string defaults via String() — false/0 are not emptied", () => {
    const form = {
      schema: {
        properties: {
          num: { title: "Num", default: 0 },
          bool: { title: "Bool", default: false },
          arr: { title: "Arr", default: [1, 2] },
          obj: { title: "Obj", default: { a: 1 } },
        },
      },
    };
    expect(appendixEntriesFromForm(form).map((e) => e.value)).toEqual([
      "0",
      "false",
      "1,2",
      "[object Object]",
    ]);
  });

  it("skips properties whose value is not an object, keeping neighbours in order", () => {
    const form = {
      schema: {
        properties: {
          good: { title: "G", default: "x" },
          bad: "nope",
          nil: null,
          good2: { title: "G2", default: "y" },
        },
      },
    };
    expect(appendixEntriesFromForm(form).map((e) => e.label)).toEqual(["G", "G2"]);
  });

  it("treats a bare ui:widget 'sql' as type 'sql'", () => {
    const form = {
      schema: { properties: { q: { default: "SELECT 1" } } },
      uiSchema: { q: { "ui:widget": "sql" } },
    };
    expect(appendixEntriesFromForm(form)[0].type).toBe("sql");
  });

  it("defaults to type 'text' when uiSchema is missing entirely", () => {
    const form = { schema: { properties: { a: { default: "x" } } } };
    expect(appendixEntriesFromForm(form)[0].type).toBe("text");
  });

  it("falls back to the key when title is a non-string", () => {
    const form = { schema: { properties: { foo: { title: 42, default: "x" } } } };
    expect(appendixEntriesFromForm(form)[0].label).toBe("foo");
  });

  it("ignores schema.type — derives rows regardless of declared type", () => {
    const form = { schema: { type: "array", properties: { a: { title: "A", default: "x" } } } };
    expect(appendixEntriesFromForm(form)).toEqual([{ label: "A", value: "x", type: "text" }]);
  });

  it("does NOT derive rows from root additionalProperties (passthrough only)", () => {
    const form = { schema: { type: "object", additionalProperties: { type: "string" } } };
    expect(appendixEntriesFromForm(form)).toEqual([]);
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

  it("omits nodes whose form has no appendix properties", () => {
    const heights = computeAppendixHeights([{ id: "a", form: formOf({}) }, { id: "b" }]);
    expect(heights.size).toBe(0);
  });

  it("includes only nodes whose form has at least one property", () => {
    const heights = computeAppendixHeights([
      { id: "a", form: formOf({}) }, // no entries
      { id: "b", form: formOf({ id: { label: "ID", value: "x", type: "text" } }) },
      { id: "c", form: formOf({ sql: { label: "SQL", value: "SELECT 1\nFROM t", type: "pre" } }) },
    ]);
    expect(heights.has("a")).toBe(false);
    expect(heights.get("b")).toBeGreaterThan(0);
    expect(heights.get("c")).toBeGreaterThan(0);
    // Pre row with newlines must reserve more than a single text row.
    expect(heights.get("c")).toBeGreaterThan(heights.get("b") ?? 0);
  });

  it("is purely a function of the node set (no toggle / visibility input)", () => {
    const nodes = [{ id: "a", form: formOf({ id: { label: "ID", value: "x", type: "text" } }) }];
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
    { id: "a", form: formOf({ sql: sql10 }) }, // tall appendix
    { id: "b", form: formOf({ id: shortText }) }, // short appendix
    { id: "c", form: formOf({}) }, // no appendix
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
      nodes: [{ id: "a", form: formOf({ id: shortText }) }],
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
        { id: "wide", form: formOf({ sql: wideSql }) },
        { id: "huge", form: formOf({ pre: huge }) },
        { id: "narrow", form: formOf({ id: shortText }) },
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
      nodes: [{ id: "a", form: formOf({ id: shortText }) }],
      direction: "horizontal",
      nodeWidth: 200,
      nodeHeight: 80,
    });
    const raw = estimateAppendixHeight([shortText]);
    expect(heightOverrides.get("a")).toBe(raw + 24);
  });

  it("sideGapPx parameter is honoured", () => {
    const { widthOverrides } = computeAppendixBounds({
      nodes: [{ id: "a", form: formOf({ id: shortText }) }],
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
