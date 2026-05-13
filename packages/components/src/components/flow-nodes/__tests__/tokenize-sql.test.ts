import { describe, expect, it } from "vitest";
import { tokenizeSql, SQL_TOKEN_CLASSES } from "../tokenize-sql";

describe("tokenizeSql", () => {
  it("classifies SELECT/FROM/WHERE as keywords (case-insensitive)", () => {
    const t = tokenizeSql("SELECT * FROM users WHERE id = 1");
    const keywords = t.filter((x) => x.kind === "keyword").map((x) => x.text.toLowerCase());
    expect(keywords).toContain("select");
    expect(keywords).toContain("from");
    expect(keywords).toContain("where");
  });

  it("lowercase keywords are also classified as keywords", () => {
    const t = tokenizeSql("select * from t");
    expect(t.filter((x) => x.kind === "keyword").map((x) => x.text)).toContain("select");
  });

  it("preserves original casing in the emitted token", () => {
    const t = tokenizeSql("SeLeCt 1");
    const sel = t.find((x) => x.text.toLowerCase() === "select");
    expect(sel?.text).toBe("SeLeCt");
  });

  it("classifies single-quoted strings", () => {
    const t = tokenizeSql("WHERE name = 'Vlad'");
    expect(t.some((x) => x.kind === "string" && x.text === "'Vlad'")).toBe(true);
  });

  it("handles escaped quote inside a string ('' is the SQL escape)", () => {
    const t = tokenizeSql("'O''Reilly'");
    const s = t.find((x) => x.kind === "string");
    expect(s?.text).toBe("'O''Reilly'");
  });

  it("classifies -- line comments to end of line", () => {
    const t = tokenizeSql("SELECT 1 -- trailing comment\nFROM t");
    const c = t.find((x) => x.kind === "comment");
    expect(c?.text).toBe("-- trailing comment");
  });

  it("classifies /* */ block comments", () => {
    const t = tokenizeSql("/* multi\n   line */ SELECT 1");
    const c = t.find((x) => x.kind === "comment");
    expect(c?.text).toBe("/* multi\n   line */");
  });

  it("classifies integers and decimals as numbers", () => {
    const t = tokenizeSql("VALUES (1, 2.5)");
    const numbers = t.filter((x) => x.kind === "number").map((x) => x.text);
    expect(numbers).toEqual(["1", "2.5"]);
  });

  it("classifies non-keyword identifiers", () => {
    const t = tokenizeSql("SELECT user_id FROM t");
    expect(t.some((x) => x.kind === "identifier" && x.text === "user_id")).toBe(true);
  });

  it("emits whitespace tokens (so the rendered text is faithful)", () => {
    const t = tokenizeSql("a b");
    expect(t.some((x) => x.kind === "whitespace")).toBe(true);
  });

  it("concatenating token texts reproduces the input verbatim", () => {
    const src = "SELECT a.id, COUNT(*)\nFROM users a\nWHERE a.email = 'x' -- demo";
    expect(
      tokenizeSql(src)
        .map((x) => x.text)
        .join(""),
    ).toBe(src);
  });

  it("never loops on unclassifiable input", () => {
    // `~` isn't in any pattern; fallback emits it as a single punctuation char.
    const t = tokenizeSql("~");
    expect(t).toEqual([{ kind: "punctuation", text: "~" }]);
  });

  it("returns empty for empty input", () => {
    expect(tokenizeSql("")).toEqual([]);
  });

  it("SQL_TOKEN_CLASSES covers every emitted kind", () => {
    const sample = tokenizeSql("SELECT a, 1, 'x' -- c\nFROM t");
    for (const tok of sample) {
      expect(SQL_TOKEN_CLASSES[tok.kind]).not.toBeUndefined();
    }
  });
});
