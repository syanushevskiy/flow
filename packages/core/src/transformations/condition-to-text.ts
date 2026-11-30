import type {
  ConditionComparand,
  ConditionComparisonOperator,
  ConditionExpression,
  ConditionOperand,
  EdgeCondition,
} from "com.db.tws.xsight.flow.api";

/**
 * Renders a structured {@link EdgeCondition} as a plain-English sentence —
 * `status is "approved" and role is "admin"` — the wording the condition
 * builder previews and a reader sees first (the CEL form, `conditionToCel`,
 * is the executable one). Pure and framework-agnostic.
 *
 * {@link conditionToTokens} gives the same sentence split into typed pieces
 * so a UI can style fields, operators, values and joiners apart;
 * {@link conditionToText} is those pieces joined into one string.
 */

/** Each comparison operator key → the words a sentence uses for it. */
export const CONDITION_OPERATOR_PHRASES: Readonly<Record<ConditionComparisonOperator, string>> = {
  equals: "is",
  notEquals: "is not",
  greaterThan: "is greater than",
  greaterThanOrEquals: "is at least",
  lessThan: "is less than",
  lessThanOrEquals: "is at most",
};

const COMPARISON_KEYS = Object.keys(CONDITION_OPERATOR_PHRASES) as ConditionComparisonOperator[];

/** One piece of a condition sentence. */
export interface ConditionTextToken {
  kind: "field" | "operator" | "value" | "join" | "open" | "close";
  text: string;
}

/** A literal as a sentence shows it: text quoted, numbers and booleans bare. */
const valueText = (value: ConditionOperand): string =>
  typeof value === "string" ? JSON.stringify(value) : String(value);

const isGroup = (expr: ConditionExpression): boolean => "and" in expr || "or" in expr;

function comparisonTokens(
  key: ConditionComparisonOperator,
  [value, field]: ConditionComparand,
): ConditionTextToken[] {
  // The comparand is `[value, field]`; a sentence reads `field <op> value`.
  return [
    { kind: "field", text: String(field) },
    { kind: "operator", text: CONDITION_OPERATOR_PHRASES[key] },
    { kind: "value", text: valueText(value) },
  ];
}

function groupTokens(children: ConditionExpression[], join: "and" | "or"): ConditionTextToken[] {
  return children.flatMap((child, index) => {
    const inner = expressionTokens(child);
    // A nested group is parenthesised so which joiner binds tighter is plain.
    const part: ConditionTextToken[] = isGroup(child)
      ? [{ kind: "open", text: "(" }, ...inner, { kind: "close", text: ")" }]
      : inner;
    return index === 0 ? part : [{ kind: "join", text: join }, ...part];
  });
}

function expressionTokens(expr: ConditionExpression): ConditionTextToken[] {
  if ("and" in expr) return groupTokens(expr.and, "and");
  if ("or" in expr) return groupTokens(expr.or, "or");
  const key = COMPARISON_KEYS.find((candidate) => candidate in expr);
  // An unknown operator key renders nothing rather than throw.
  return key ? comparisonTokens(key, (expr as Record<typeof key, ConditionComparand>)[key]) : [];
}

/** The condition as typed sentence pieces, in reading order. */
export function conditionToTokens(condition: EdgeCondition): ConditionTextToken[] {
  return expressionTokens(condition.expression);
}

/** The condition as one sentence: `amount is at least 100 and (tier is "gold" or vip is true)`. */
export function conditionToText(condition: EdgeCondition): string {
  return conditionToTokens(condition)
    .map((token) => token.text)
    .join(" ")
    .replace(/\( /g, "(")
    .replace(/ \)/g, ")");
}
