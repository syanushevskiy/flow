/**
 * Lightweight, dependency-free SQL tokenizer used by {@link NodeAppendixList}
 * to render `type: "sql"` appendix rows with syntax colouring.
 *
 * Trade-offs (Katya + Ren accepted):
 *  - **Standard SQL keywords only** — no dialect-specific (Postgres `RETURNING`
 *    aside, which is widely useful). Matching is case-insensitive but the
 *    token's original casing is preserved in the emitted text.
 *  - **Brittle by design**: handwritten patterns, not a real parser.
 *    Mis-colouring is cosmetic, not a crash; the tokenizer always makes
 *    forward progress (no input character is ever dropped or duplicated).
 *  - **Greedy table lookup** — the first pattern that matches at the
 *    current offset wins. Patterns are ordered so more-specific rules
 *    (comments, strings, keywords) win over more-generic ones (identifiers).
 */

export type SqlTokenKind =
  | "keyword"
  | "string"
  | "comment"
  | "number"
  | "identifier"
  | "punctuation"
  | "whitespace";

export interface SqlToken {
  kind: SqlTokenKind;
  text: string;
}

const KEYWORDS = new Set([
  "select",
  "from",
  "where",
  "and",
  "or",
  "not",
  "in",
  "is",
  "null",
  "true",
  "false",
  "as",
  "on",
  "join",
  "inner",
  "left",
  "right",
  "outer",
  "full",
  "cross",
  "group",
  "by",
  "order",
  "having",
  "limit",
  "offset",
  "insert",
  "into",
  "values",
  "update",
  "set",
  "delete",
  "returning",
  "begin",
  "commit",
  "rollback",
  "with",
  "case",
  "when",
  "then",
  "else",
  "end",
  "for",
  "skip",
  "locked",
  "asc",
  "desc",
  "distinct",
  "union",
  "all",
  "between",
  "like",
  "exists",
  "primary",
  "key",
  "foreign",
  "references",
  "default",
  "create",
  "alter",
  "drop",
  "table",
  "index",
  "view",
  "if",
  "now",
]);

interface Pattern {
  kind: SqlTokenKind;
  regex: RegExp;
}

// Sticky (`y`) regexes — matched in place at the cursor via `lastIndex`,
// so the tokenizer never slices the remaining input (that was O(L·T): a
// fresh substring per token boundary). Order matters: comments / strings /
// numbers / keywords / identifiers / punctuation / whitespace.
const PATTERNS: ReadonlyArray<Pattern> = [
  { kind: "comment", regex: /--[^\n]*/y },
  { kind: "comment", regex: /\/\*[\s\S]*?\*\//y },
  { kind: "string", regex: /'(?:[^']|'')*'/y },
  { kind: "number", regex: /\d+(?:\.\d+)?/y },
  // Identifier-shaped — kept generic; keyword promotion happens after match.
  { kind: "identifier", regex: /[A-Za-z_$][\w$]*/y },
  { kind: "punctuation", regex: /[(),;.*=<>!+\-/[\]{}@:|^?]/y },
  { kind: "whitespace", regex: /\s+/y },
];

/**
 * Tokenises an SQL string. Always consumes the entire input — characters
 * the table can't classify fall through as single-char "punctuation"
 * tokens so the renderer never silently drops content.
 */
export function tokenizeSql(source: string): SqlToken[] {
  const out: SqlToken[] = [];
  let i = 0;
  while (i < source.length) {
    let matched = false;
    for (const { kind, regex } of PATTERNS) {
      regex.lastIndex = i;
      const m = regex.exec(source);
      if (!m || m[0].length === 0) continue;
      const text = m[0];
      const finalKind: SqlTokenKind =
        kind === "identifier" && KEYWORDS.has(text.toLowerCase()) ? "keyword" : kind;
      out.push({ kind: finalKind, text });
      i += text.length;
      matched = true;
      break;
    }
    if (!matched) {
      // Forward-progress fallback: unknown char becomes punctuation so we
      // never loop forever on adversarial input.
      out.push({ kind: "punctuation", text: source[i] });
      i++;
    }
  }
  return out;
}

/**
 * Tailwind class names for each token kind. Kept here so the renderer
 * (`NodeAppendixList`) stays simple — just a lookup, no conditionals.
 * Colours go through theme tokens so dark mode works.
 */
export const SQL_TOKEN_CLASSES: Record<SqlTokenKind, string> = {
  keyword: "text-primary font-semibold",
  string: "text-emerald-700 dark:text-emerald-400",
  comment: "text-muted-foreground italic",
  number: "text-amber-700 dark:text-amber-400",
  identifier: "text-foreground",
  punctuation: "text-muted-foreground",
  whitespace: "",
};
