/**
 * Structured branching condition stored at `FlowEdge.data.condition`.
 *
 * The shape mirrors `condition.json` exactly: a condition is
 * `{ expression: <expr> }`, and an expression is a **single-key object whose
 * key is the operator** (there is no `"operator"` field):
 *
 * ```json
 * {
 *   "expression": {
 *     "or": [
 *       { "and": [ { "equals": ["LRG", "LRGMessageType"] } ] },
 *       { "equals": ["P002", "Poo2 Message Type"] }
 *     ]
 *   }
 * }
 * ```
 *
 * Logical operators (`and`/`or`) take an array of sub-expressions; comparison
 * operators take a `[value, field]` pair. The AST is the source of truth; it
 * is compiled to an executable expression (e.g. CEL via `conditionToCel` in
 * `core`) for display and server-side evaluation.
 */

/** A comparison operand — a literal value or a field reference. The format
 *  does not distinguish them structurally; by convention the pair is
 *  `[value, field]` (see `condition.json`'s `equals`). */
export type ConditionOperand = string | number | boolean;

/** Comparison arguments: `[value, field]`. */
export type ConditionComparand = [ConditionOperand, ConditionOperand];

/**
 * A condition expression — a single-key object. Logical keys nest
 * expressions; comparison keys carry a `[value, field]` pair.
 */
export type ConditionExpression =
  | { and: ConditionExpression[] }
  | { or: ConditionExpression[] }
  | { equals: ConditionComparand }
  | { notEquals: ConditionComparand }
  | { greaterThan: ConditionComparand }
  | { greaterThanOrEquals: ConditionComparand }
  | { lessThan: ConditionComparand }
  | { lessThanOrEquals: ConditionComparand };

/** The logical operator keys — they nest sub-expressions. */
export type ConditionLogicalOperator = "and" | "or";

/** The comparison operator keys — they carry a `[value, field]` pair. */
export type ConditionComparisonOperator =
  | "equals"
  | "notEquals"
  | "greaterThan"
  | "greaterThanOrEquals"
  | "lessThan"
  | "lessThanOrEquals";

/** Stored at `FlowEdge.data.condition` (mirrors `condition.json`'s `condition`). */
export interface EdgeCondition {
  expression: ConditionExpression;
}
