import { useCallback, useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import type { ConditionComparisonOperator, EdgeCondition } from "com.db.tws.xsight.flow.api";
import {
  conditionToCel,
  conditionToText,
  conditionToTokens,
  type ConditionTextToken,
} from "com.db.tws.xsight.flow.core";
import {
  FIELD_PROBLEM,
  MAX_GROUP_DEPTH,
  compileConditionDraft,
  countRules,
  editConditionDraft,
  emptyRoot,
  isGroupDraft,
  isTypedMistake,
  parseConditionDraft,
  type ConditionDraftEdit,
  type ConditionDraftNode,
  type ConditionJoin,
  type ConditionValueKind,
  type GroupDraft,
  type RuleDraft,
} from "./condition-draft.utils";

/**
 * All the logic of the edge **condition builder** (`ConditionBuilder` is
 * its JSX only): the draft tree the user edits, the view the component
 * renders — every label, number and problem already worked out — the live
 * preview (a plain sentence plus the CEL the server runs) and `commit`,
 * which Save calls to get what to store.
 *
 * Problems stay quiet while the user is still filling a rule in; a typed
 * mistake ("abc" for a number) shows at once, and a Save that finds
 * unfinished rules shows them all and moves focus to the first one.
 */

export interface ConditionOption<V extends string> {
  value: V;
  label: string;
}

/** Words, not symbols: a rule then reads as a phrase — `amount at least 100`. */
export const CONDITION_OPERATOR_OPTIONS: readonly ConditionOption<ConditionComparisonOperator>[] = [
  { value: "equals", label: "is" },
  { value: "notEquals", label: "is not" },
  { value: "greaterThan", label: "greater than" },
  { value: "greaterThanOrEquals", label: "at least" },
  { value: "lessThan", label: "less than" },
  { value: "lessThanOrEquals", label: "at most" },
];

const FIELD_PLACEHOLDER = "field";

/** Width in characters for an input that sizes to its text (the `size` attribute fallback). */
const sizeFor = (text: string, placeholder: string): number =>
  Math.min(24, Math.max(3, text.length, placeholder.length) + 1);

const VALUE_KIND_TEXT: Record<ConditionValueKind, { badge: string; name: string }> = {
  text: { badge: "abc", name: "text" },
  number: { badge: "123", name: "number" },
  boolean: { badge: "T/F", name: "true / false" },
};

const NEXT_VALUE_KIND: Record<ConditionValueKind, ConditionValueKind> = {
  text: "number",
  number: "boolean",
  boolean: "text",
};

const VALUE_PLACEHOLDER: Record<ConditionValueKind, string> = {
  text: "value",
  number: "0",
  boolean: "",
};

export interface ConditionRuleView {
  kind: "rule";
  id: string;
  /** Its place for people: "1", "2.1". */
  number: string;
  field: string;
  operator: ConditionComparisonOperator;
  value: string;
  valueKind: ConditionValueKind;
  fieldPlaceholder: string;
  valuePlaceholder: string;
  /** Character widths the field and value inputs size to. */
  fieldSize: number;
  valueSize: number;
  /** The value-kind toggle: its badge, and the kind a press switches to. */
  kindBadge: string;
  nextValueKind: ConditionValueKind;
  /** The problem to show now, if any — and which control it is about. */
  problem?: string;
  fieldInvalid: boolean;
  valueInvalid: boolean;
  /** Id of the problem text, for `aria-describedby`. */
  problemId: string;
  labels: {
    rule: string;
    field: string;
    operator: string;
    value: string;
    valueKind: string;
    remove: string;
  };
}

export interface ConditionGroupView {
  kind: "group";
  id: string;
  /** "" for the root, "2", "2.3" for nested groups. */
  number: string;
  depth: number;
  isRoot: boolean;
  join: ConditionJoin;
  parts: ConditionNodeView[];
  canAddGroup: boolean;
  problem?: string;
  labels: {
    group: string;
    joiner: string;
    addRule: string;
    addGroup: string;
    remove: string;
  };
}

export type ConditionNodeView = ConditionRuleView | ConditionGroupView;

/** How a sentence piece is styled: fields, operator words, values, each joiner, parentheses. */
export type ConditionTokenStyle = "field" | "operator" | "value" | "and" | "or" | "paren";

export interface ConditionTokenView {
  key: string;
  text: string;
  style: ConditionTokenStyle;
  /** A space goes before it — not at the start, after "(" or before ")". */
  spaced: boolean;
}

export type ConditionPreview =
  | { status: "always"; message: string }
  | { status: "incomplete"; message: string; revealed: boolean }
  | { status: "complete"; tokens: ConditionTokenView[]; text: string; cel: string };

export type ConditionCommit =
  | { ok: true; changed: false }
  | { ok: true; changed: true; condition: EdgeCondition | undefined }
  | { ok: false };

export interface ConditionBuilderState {
  readOnly: boolean;
  root: ConditionGroupView;
  /** Set when the stored condition has parts the builder cannot edit: shown as its CEL, kept as it is. */
  unsupported: { cel: string } | null;
  preview: ConditionPreview;
  /** No rules at all — the edge is always taken. */
  empty: boolean;
  ruleCount: number;
  /** "1 rule", "3 rules" — empty when there are none. */
  ruleCountLabel: string;
  /** Id of the builder's heading, for `aria-labelledby`. */
  headingId: string;
  operatorOptions: readonly ConditionOption<ConditionComparisonOperator>[];
  fieldSuggestions: readonly string[];
  /** Id of the shared `<datalist>` of field suggestions. */
  fieldListId: string;
  rootRef: RefObject<HTMLDivElement | null>;
  setField: (id: string, field: string) => void;
  setOperator: (id: string, operator: ConditionComparisonOperator) => void;
  setValue: (id: string, value: string) => void;
  setValueKind: (id: string, kind: ConditionValueKind) => void;
  setJoin: (id: string, join: ConditionJoin) => void;
  toggleJoin: (id: string) => void;
  addRule: (groupId: string) => void;
  addGroup: (groupId: string) => void;
  remove: (id: string) => void;
  /** Removes every rule: the edge is then always taken. */
  clear: () => void;
  /** Replaces a condition the builder cannot edit with an empty one. */
  startOver: () => void;
  /** What Save stores — or `{ ok: false }` (problems now shown, focus on the first). */
  commit: () => ConditionCommit;
}

export interface UseConditionBuilderOptions {
  /** The edge's stored `data.condition` (anything — it is validated here). */
  stored: unknown;
  readOnly: boolean;
  fieldSuggestions?: readonly string[];
}

interface ViewContext {
  problems: Readonly<Record<string, string>>;
  revealed: boolean;
  idPrefix: string;
}

function ruleView(rule: RuleDraft, number: string, ctx: ViewContext): ConditionRuleView {
  const found = ctx.problems[rule.id];
  const problem = ctx.revealed || isTypedMistake(found) ? found : undefined;
  const kind = VALUE_KIND_TEXT[rule.valueKind];
  const next = NEXT_VALUE_KIND[rule.valueKind];
  return {
    kind: "rule",
    id: rule.id,
    number,
    field: rule.field,
    operator: rule.operator,
    value: rule.value,
    valueKind: rule.valueKind,
    fieldPlaceholder: FIELD_PLACEHOLDER,
    valuePlaceholder: VALUE_PLACEHOLDER[rule.valueKind],
    fieldSize: sizeFor(rule.field, FIELD_PLACEHOLDER),
    valueSize: sizeFor(rule.value, VALUE_PLACEHOLDER[rule.valueKind]),
    kindBadge: kind.badge,
    nextValueKind: next,
    ...(problem ? { problem } : {}),
    fieldInvalid: problem === FIELD_PROBLEM,
    valueInvalid: problem !== undefined && problem !== FIELD_PROBLEM,
    problemId: `${ctx.idPrefix}-${rule.id}-problem`,
    labels: {
      rule: `Rule ${number}`,
      field: `Field of rule ${number}`,
      operator: `Operator of rule ${number}`,
      value: `Value of rule ${number}`,
      valueKind: `Rule ${number} compares ${kind.name}; switch to ${VALUE_KIND_TEXT[next].name}`,
      remove: `Remove rule ${number}`,
    },
  };
}

function groupView(
  group: GroupDraft,
  number: string,
  depth: number,
  ctx: ViewContext,
): ConditionGroupView {
  const isRoot = depth === 0;
  const parts = group.parts.map((part: ConditionDraftNode, index): ConditionNodeView => {
    const childNumber = number === "" ? String(index + 1) : `${number}.${index + 1}`;
    return isGroupDraft(part)
      ? groupView(part, childNumber, depth + 1, ctx)
      : ruleView(part, childNumber, ctx);
  });
  const found = ctx.problems[group.id];
  const other = group.join === "and" ? "or" : "and";
  const where = isRoot ? "" : ` to group ${number}`;
  return {
    kind: "group",
    id: group.id,
    number,
    depth,
    isRoot,
    join: group.join,
    parts,
    canAddGroup: depth < MAX_GROUP_DEPTH,
    ...(found && ctx.revealed ? { problem: found } : {}),
    labels: {
      group: isRoot ? "Rules" : `Group ${number}`,
      joiner: `Joined by ${group.join}; switch to ${other}`,
      addRule: `Add rule${where}`,
      addGroup: `Add group${where}`,
      remove: `Remove group ${number}`,
    },
  };
}

function previewOf(
  root: GroupDraft,
  compiled: ReturnType<typeof compileConditionDraft>,
  revealed: boolean,
): ConditionPreview {
  if (root.parts.length === 0) {
    return { status: "always", message: "No condition — this edge is always taken." };
  }
  if (!compiled.condition) {
    return {
      status: "incomplete",
      revealed,
      message: revealed
        ? `Fix ${compiled.problemCount === 1 ? "the highlighted field" : `the ${compiled.problemCount} highlighted fields`} to save the condition.`
        : "Complete every rule to preview the condition.",
    };
  }
  const { condition } = compiled;
  return {
    status: "complete",
    tokens: tokenViews(conditionToTokens(condition)),
    text: conditionToText(condition),
    cel: conditionToCel(condition),
  };
}

const styleOf = (token: ConditionTextToken): ConditionTokenStyle => {
  if (token.kind === "join") return token.text === "or" ? "or" : "and";
  if (token.kind === "open" || token.kind === "close") return "paren";
  return token.kind;
};

const tokenViews = (tokens: readonly ConditionTextToken[]): ConditionTokenView[] =>
  tokens.map((token, index) => ({
    key: `${index}`,
    text: token.text,
    style: styleOf(token),
    spaced: index > 0 && token.kind !== "close" && tokens[index - 1]?.kind !== "open",
  }));

const celOfUnsupported = (stored: unknown): string => {
  try {
    return conditionToCel(stored as EdgeCondition) || JSON.stringify(stored);
  } catch {
    return JSON.stringify(stored);
  }
};

export function useConditionBuilder({
  stored,
  readOnly,
  fieldSuggestions = [],
}: UseConditionBuilderOptions): ConditionBuilderState {
  const idPrefix = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  // Keyed on the condition's content: re-routing or re-selecting the edge
  // replaces `data` but must not wipe a half-built condition.
  const storedKey = JSON.stringify(stored ?? null);
  const [draft, setDraft] = useState(() => ({ key: storedKey, ...parseConditionDraft(stored) }));
  const [dirty, setDirty] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);

  useEffect(() => {
    if (draft.key === storedKey) return;
    setDraft({ key: storedKey, ...parseConditionDraft(stored) });
    setDirty(false);
    setRevealed(false);
    // `stored` is read through its key: the key alone decides a reset.
  }, [storedKey]);

  // After a refused Save: focus the first field that needs attention.
  useEffect(() => {
    if (focusRequest === 0) return;
    rootRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusRequest]);

  const compiled = useMemo(() => compileConditionDraft(draft.root), [draft.root]);

  const root = useMemo(
    () => groupView(draft.root, "", 0, { problems: compiled.problems, revealed, idPrefix }),
    [draft.root, compiled.problems, revealed, idPrefix],
  );

  const preview = useMemo(
    () => previewOf(draft.root, compiled, revealed),
    [draft.root, compiled, revealed],
  );

  // Keyed like the draft: on the condition's content, not its object identity.
  const unsupported = useMemo(
    () => (draft.unsupported ? { cel: celOfUnsupported(stored) } : null),
    [draft.unsupported, storedKey],
  );

  const edit = useCallback(
    (id: string, step: ConditionDraftEdit) => {
      if (readOnly) return;
      setDraft((prev) => ({ ...prev, root: editConditionDraft(prev.root, id, step) }));
      setDirty(true);
    },
    [readOnly],
  );

  const setField = useCallback(
    (id: string, field: string) => edit(id, { type: "setRule", patch: { field } }),
    [edit],
  );
  const setOperator = useCallback(
    (id: string, operator: ConditionComparisonOperator) =>
      edit(id, { type: "setRule", patch: { operator } }),
    [edit],
  );
  const setValue = useCallback(
    (id: string, value: string) => edit(id, { type: "setRule", patch: { value } }),
    [edit],
  );
  const setValueKind = useCallback(
    (id: string, valueKind: ConditionValueKind) =>
      edit(id, { type: "setRule", patch: { valueKind } }),
    [edit],
  );
  const setJoin = useCallback(
    (id: string, join: ConditionJoin) => edit(id, { type: "setJoin", join }),
    [edit],
  );
  const toggleJoin = useCallback((id: string) => edit(id, { type: "toggleJoin" }), [edit]);
  const addRule = useCallback((id: string) => edit(id, { type: "addRule" }), [edit]);
  const addGroup = useCallback((id: string) => edit(id, { type: "addGroup" }), [edit]);
  const remove = useCallback((id: string) => edit(id, { type: "remove" }), [edit]);

  const clear = useCallback(() => {
    if (readOnly) return;
    setDraft((prev) => ({ ...prev, root: emptyRoot() }));
    setDirty(true);
    setRevealed(false);
  }, [readOnly]);

  const startOver = useCallback(() => {
    if (readOnly) return;
    setDraft((prev) => ({ ...prev, root: emptyRoot(), unsupported: false }));
    setDirty(true);
  }, [readOnly]);

  const commit = useCallback((): ConditionCommit => {
    if (!dirty) return { ok: true, changed: false };
    if (compiled.problemCount > 0) {
      setRevealed(true);
      setFocusRequest((n) => n + 1);
      return { ok: false };
    }
    return { ok: true, changed: true, condition: compiled.condition };
  }, [dirty, compiled]);

  const ruleCount = countRules(draft.root);

  return {
    readOnly,
    root,
    unsupported,
    preview,
    empty: draft.root.parts.length === 0,
    ruleCount,
    ruleCountLabel: ruleCount === 0 ? "" : ruleCount === 1 ? "1 rule" : `${ruleCount} rules`,
    headingId: `${idPrefix}-heading`,
    operatorOptions: CONDITION_OPERATOR_OPTIONS,
    fieldSuggestions,
    fieldListId: `${idPrefix}-fields`,
    rootRef,
    setField,
    setOperator,
    setValue,
    setValueKind,
    setJoin,
    toggleJoin,
    addRule,
    addGroup,
    remove,
    clear,
    startOver,
    commit,
  };
}
