import type {
  ConditionComparand,
  ConditionExpression,
  ConditionOperand,
  EdgeCondition,
} from "com.db.tws.xsight.flow.api";

/**
 * Compiles a structured {@link EdgeCondition} (the `condition.json` shape:
 * single-key operator objects) into a [CEL](https://cel.dev/) expression
 * string — the executable form the server evaluates and the editor shows in
 * the Properties panel.
 *
 * Pure and framework-agnostic (lives in `core`). It only renders the
 * expression; it does not evaluate it.
 */

/** Comparison operator keys → their CEL operator. */
const COMPARISON_OPERATORS = {
  equals: "==",
  notEquals: "!=",
  greaterThan: ">",
  greaterThanOrEquals: ">=",
  lessThan: "<",
  lessThanOrEquals: "<=",
} as const;

type ComparisonKey = keyof typeof COMPARISON_OPERATORS;

/** A literal value → its CEL form (strings quoted; numbers/booleans bare). */
const valueToCel = (value: ConditionOperand): string => JSON.stringify(value);

/** A field reference → CEL. Rendered as-is for display; `condition.json` uses
 *  bare field names (which may contain spaces). */
const fieldToCel = (field: ConditionOperand): string => String(field);

const isGroup = (expr: ConditionExpression): boolean => "and" in expr || "or" in expr;

const comparisonToCel = (key: ComparisonKey, [value, field]: ConditionComparand): string =>
  // Comparand is `[value, field]` → render as `field <op> value`.
  `${fieldToCel(field)} ${COMPARISON_OPERATORS[key]} ${valueToCel(value)}`;

const groupToCel = (children: ConditionExpression[], joiner: " && " | " || "): string =>
  children
    // Parenthesise nested groups so combinator precedence is explicit.
    .map((child) => (isGroup(child) ? `(${expressionToCel(child)})` : expressionToCel(child)))
    .join(joiner);

function expressionToCel(expr: ConditionExpression): string {
  if ("and" in expr) return groupToCel(expr.and, " && ");
  if ("or" in expr) return groupToCel(expr.or, " || ");
  for (const key of Object.keys(COMPARISON_OPERATORS) as ComparisonKey[]) {
    if (key in expr)
      return comparisonToCel(key, (expr as Record<ComparisonKey, ConditionComparand>)[key]);
  }
  return ""; // unknown operator key — render nothing rather than throw
}

export function conditionToCel(condition: EdgeCondition): string {
  return expressionToCel(condition.expression);
}
