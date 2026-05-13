import { describe, expect, it } from "vitest";
import {
  extractAppendixEntries,
  isAppendixEntry,
  type AppendixEntry,
} from "../node-appendix.utils";

describe("isAppendixEntry", () => {
  it("matches a full {label, value, type:'text'} object", () => {
    expect(isAppendixEntry({ label: "Action ID", value: "x", type: "text" })).toBe(true);
  });

  it("matches a full {label, value, type:'pre'} object", () => {
    expect(isAppendixEntry({ label: "SQL", value: "SELECT 1", type: "pre" })).toBe(true);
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
