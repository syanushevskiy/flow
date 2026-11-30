import type {
  ConditionComparisonOperator,
  ConditionExpression,
  ConditionLogicalOperator,
  ConditionOperand,
  EdgeCondition,
  FlowEdge,
} from "com.db.tws.xsight.flow.api";

/**
 * The condition builder's draft: the edge's `data.condition` AST as a tree
 * the user edits step by step — groups ("all of" / "any of") holding rules
 * (field, operator, value) and further groups — and the way back to the AST
 * on Save. Pure functions and types; `useConditionBuilder` holds the state.
 *
 * The draft keeps what the user TYPED (a value is text until it is saved),
 * so an unfinished rule is never lost and every problem can be shown where
 * it is. A rule's value has a kind — text, number or true/false — because
 * the stored operand is typed: `"100"` and `100` are different conditions.
 */

export type ConditionJoin = ConditionLogicalOperator;
export type ConditionValueKind = "text" | "number" | "boolean";

export interface RuleDraft {
  kind: "rule";
  id: string;
  field: string;
  operator: ConditionComparisonOperator;
  /** The value as typed; `"true"` / `"false"` for a boolean. */
  value: string;
  valueKind: ConditionValueKind;
}

export interface GroupDraft {
  kind: "group";
  id: string;
  join: ConditionJoin;
  parts: ConditionDraftNode[];
}

export type ConditionDraftNode = RuleDraft | GroupDraft;

/** One step of editing the draft, applied at a node by id. */
export type ConditionDraftEdit =
  | {
      type: "setRule";
      patch: Partial<Pick<RuleDraft, "field" | "operator" | "value" | "valueKind">>;
    }
  | { type: "setJoin"; join: ConditionJoin }
  | { type: "toggleJoin" }
  | { type: "addRule" }
  | { type: "addGroup" }
  | { type: "remove" };

/** Deepest a group may nest below the root: three levels stay readable in a narrow form. */
export const MAX_GROUP_DEPTH = 2;

export const COMPARISON_OPERATORS: readonly ConditionComparisonOperator[] = [
  "equals",
  "notEquals",
  "greaterThan",
  "greaterThanOrEquals",
  "lessThan",
  "lessThanOrEquals",
];

/** Operators that order values — a number is what they usually compare. */
const ORDERING_OPERATORS = new Set<ConditionComparisonOperator>([
  "greaterThan",
  "greaterThanOrEquals",
  "lessThan",
  "lessThanOrEquals",
]);

let draftIdSeq = 0;
const nextDraftId = (prefix: "r" | "g"): string => `${prefix}${++draftIdSeq}`;

export const newRule = (): RuleDraft => ({
  kind: "rule",
  id: nextDraftId("r"),
  field: "",
  operator: "equals",
  value: "",
  valueKind: "text",
});

/** A new group holds one blank rule and joins the other way from its parent — that is why one groups. */
export const newGroup = (parentJoin: ConditionJoin): GroupDraft => ({
  kind: "group",
  id: nextDraftId("g"),
  join: parentJoin === "and" ? "or" : "and",
  parts: [newRule()],
});

/** The root with nothing in it: no condition, the edge is always taken. */
export const emptyRoot = (): GroupDraft => ({
  kind: "group",
  id: nextDraftId("g"),
  join: "and",
  parts: [],
});

export const isGroupDraft = (node: ConditionDraftNode): node is GroupDraft => node.kind === "group";

const isNumeric = (text: string): boolean => text.trim() !== "" && Number.isFinite(Number(text));

const kindOfOperand = (value: ConditionOperand): ConditionValueKind =>
  typeof value === "number" ? "number" : typeof value === "boolean" ? "boolean" : "text";

const isOperand = (value: unknown): value is ConditionOperand =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean";

/** One stored expression as a draft node — `null` when any part of it is not one the builder edits. */
function draftOfExpression(expr: unknown): ConditionDraftNode | null {
  if (!expr || typeof expr !== "object" || Array.isArray(expr)) return null;
  const keys = Object.keys(expr);
  if (keys.length !== 1) return null;
  const [key] = keys as [string];
  const arg = (expr as Record<string, unknown>)[key];
  if (key === "and" || key === "or") {
    if (!Array.isArray(arg)) return null;
    const parts = arg.map(draftOfExpression);
    if (parts.some((part) => part === null)) return null;
    return { kind: "group", id: nextDraftId("g"), join: key, parts: parts as ConditionDraftNode[] };
  }
  if (!COMPARISON_OPERATORS.includes(key as ConditionComparisonOperator)) return null;
  if (!Array.isArray(arg) || arg.length !== 2 || !isOperand(arg[0]) || !isOperand(arg[1])) {
    return null;
  }
  const [value, field] = arg as [ConditionOperand, ConditionOperand];
  return {
    kind: "rule",
    id: nextDraftId("r"),
    field: String(field),
    operator: key as ConditionComparisonOperator,
    value: String(value),
    valueKind: kindOfOperand(value),
  };
}

export interface ParsedConditionDraft {
  root: GroupDraft;
  /** The stored condition has parts the builder cannot edit; `root` is then empty. */
  unsupported: boolean;
}

/**
 * The stored `data.condition` as the builder's tree. No condition is an
 * empty root; a lone comparison becomes a root of one rule. A condition the
 * builder cannot read (an operator it does not know) is reported, never
 * guessed at — the form keeps it untouched unless the user starts over.
 */
export function parseConditionDraft(stored: unknown): ParsedConditionDraft {
  if (stored === undefined || stored === null) return { root: emptyRoot(), unsupported: false };
  const expression = (stored as { expression?: unknown }).expression;
  const node = draftOfExpression(expression);
  if (node === null) return { root: emptyRoot(), unsupported: true };
  if (isGroupDraft(node)) return { root: node, unsupported: false };
  return { root: { ...emptyRoot(), parts: [node] }, unsupported: false };
}

/** A rule with `patch` applied — and the value kind kept sensible for the operator. */
function patchedRule(
  rule: RuleDraft,
  patch: Extract<ConditionDraftEdit, { type: "setRule" }>["patch"],
): RuleDraft {
  const next: RuleDraft = { ...rule, ...patch };
  // Picking "at least" for a blank or numeric text value means a number.
  if (
    patch.operator !== undefined &&
    ORDERING_OPERATORS.has(patch.operator) &&
    next.valueKind === "text" &&
    (next.value.trim() === "" || isNumeric(next.value))
  ) {
    next.valueKind = "number";
  }
  if (patch.valueKind !== undefined && patch.valueKind !== rule.valueKind) {
    if (patch.valueKind === "boolean") next.value = next.value === "false" ? "false" : "true";
    else if (rule.valueKind === "boolean") next.value = "";
  }
  return next;
}

/** The tree with `edit` applied at the node `id`, immutably; an edit that does not fit its node changes nothing. */
export function editConditionDraft(
  root: GroupDraft,
  id: string,
  edit: ConditionDraftEdit,
): GroupDraft {
  const apply = (node: ConditionDraftNode, depth: number): ConditionDraftNode | null => {
    if (node.id === id) {
      if (edit.type === "remove") return node === root ? node : null;
      if (edit.type === "setRule") return isGroupDraft(node) ? node : patchedRule(node, edit.patch);
      if (!isGroupDraft(node)) return node;
      if (edit.type === "setJoin") return { ...node, join: edit.join };
      if (edit.type === "toggleJoin") return { ...node, join: node.join === "and" ? "or" : "and" };
      if (edit.type === "addRule") return { ...node, parts: [...node.parts, newRule()] };
      return depth >= MAX_GROUP_DEPTH
        ? node
        : { ...node, parts: [...node.parts, newGroup(node.join)] };
    }
    if (!isGroupDraft(node)) return node;
    const parts = node.parts.flatMap((part) => {
      const edited = apply(part, depth + 1);
      return edited === null ? [] : [edited];
    });
    return parts.length === node.parts.length && parts.every((part, i) => part === node.parts[i])
      ? node
      : { ...node, parts };
  };
  const edited = apply(root, 0);
  return edited && isGroupDraft(edited) ? edited : root;
}

export const FIELD_PROBLEM = "Pick a field";

/** What is wrong with one rule, in words the form shows under it — `undefined` when it holds. */
export function ruleProblem(rule: RuleDraft): string | undefined {
  if (rule.field.trim() === "") return FIELD_PROBLEM;
  const value = rule.value.trim();
  if (rule.valueKind === "number") {
    if (value === "") return "Enter a number";
    if (!isNumeric(value)) return "Not a number";
  }
  if (rule.valueKind === "text" && value === "") return "Enter a value";
  return undefined;
}

/** Whether a problem is a mistake already typed (shown at once) rather than something not filled in yet. */
export const isTypedMistake = (problem: string | undefined): boolean => problem === "Not a number";

export const EMPTY_GROUP_PROBLEM = "Add a rule to this group, or remove it";

const operandOf = (rule: RuleDraft): ConditionOperand => {
  const value = rule.value.trim();
  if (rule.valueKind === "number") return Number(value);
  if (rule.valueKind === "boolean") return value === "true";
  return value;
};

export interface CompiledConditionDraft {
  /** What Save stores — `undefined` for no condition (an empty root) or while there are problems. */
  condition: EdgeCondition | undefined;
  /** Problems by node id, for every rule and group that does not hold yet. */
  problems: Readonly<Record<string, string>>;
  problemCount: number;
}

/**
 * The tree as the stored AST. A group of one part is that part (a root of a
 * single rule saves `{ equals: […] }`, as the examples store it), an empty
 * root is no condition, an empty nested group is a problem.
 */
export function compileConditionDraft(root: GroupDraft): CompiledConditionDraft {
  const problems: Record<string, string> = {};
  const compile = (node: ConditionDraftNode): ConditionExpression | undefined => {
    if (!isGroupDraft(node)) {
      const problem = ruleProblem(node);
      if (problem) {
        problems[node.id] = problem;
        return undefined;
      }
      // The stored comparand is `[value, field]`.
      return { [node.operator]: [operandOf(node), node.field.trim()] } as ConditionExpression;
    }
    if (node.parts.length === 0) {
      if (node !== root) problems[node.id] = EMPTY_GROUP_PROBLEM;
      return undefined;
    }
    const parts = node.parts.map(compile);
    if (parts.some((part) => part === undefined)) return undefined;
    const expressions = parts as ConditionExpression[];
    if (expressions.length === 1) return expressions[0];
    return (
      node.join === "and" ? { and: expressions } : { or: expressions }
    ) as ConditionExpression;
  };
  const expression = compile(root);
  const problemCount = Object.keys(problems).length;
  return {
    condition: problemCount === 0 && expression ? { expression } : undefined,
    problems,
    problemCount,
  };
}

/** Every field the flow's edge conditions already test — what the builder suggests for a new rule. */
export function knownConditionFields(edges: readonly FlowEdge[]): string[] {
  const fields = new Set<string>();
  const walk = (expr: unknown): void => {
    if (!expr || typeof expr !== "object") return;
    for (const [key, arg] of Object.entries(expr)) {
      if ((key === "and" || key === "or") && Array.isArray(arg)) arg.forEach(walk);
      else if (Array.isArray(arg) && arg.length === 2 && isOperand(arg[1]))
        fields.add(String(arg[1]));
    }
  };
  for (const edge of edges) {
    walk((edge.data?.condition as { expression?: unknown } | undefined)?.expression);
  }
  return [...fields].sort((a, b) => a.localeCompare(b));
}

export function countRules(node: ConditionDraftNode): number {
  return isGroupDraft(node) ? node.parts.reduce((sum, part) => sum + countRules(part), 0) : 1;
}
