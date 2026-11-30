import { describe, expect, it } from "vitest";
import type { EdgeCondition, FlowEdge } from "com.db.tws.xsight.flow.api";
import {
  EMPTY_GROUP_PROBLEM,
  MAX_GROUP_DEPTH,
  compileConditionDraft,
  editConditionDraft,
  isGroupDraft,
  knownConditionFields,
  parseConditionDraft,
  ruleProblem,
  type GroupDraft,
  type RuleDraft,
} from "../condition-draft.utils";

const roundTrip = (condition: EdgeCondition) =>
  compileConditionDraft(parseConditionDraft(condition).root).condition;

const firstRule = (root: GroupDraft): RuleDraft => root.parts[0] as RuleDraft;

describe("parseConditionDraft / compileConditionDraft", () => {
  it.each<[string, EdgeCondition]>([
    ["a lone comparison", { expression: { equals: ["order", "type"] } }],
    [
      "an `and` of two comparisons",
      { expression: { and: [{ equals: ["approved", "status"] }, { equals: ["admin", "role"] }] } },
    ],
    ["a number operand", { expression: { greaterThanOrEquals: [100, "amount"] } }],
    ["a boolean operand", { expression: { equals: [true, "vip"] } }],
    [
      "the condition.json example (nested groups, field names with spaces)",
      {
        expression: {
          or: [
            {
              and: [{ equals: ["LRG", "LRGMessageType"] }, { equals: ["OPCUAT", "UAT Receiver"] }],
            },
            { equals: ["P002", "Poo2 Message Type"] },
          ],
        },
      },
    ],
  ])("round-trips %s unchanged", (_name, condition) => {
    expect(roundTrip(condition)).toEqual(condition);
  });

  it("no stored condition is an empty root, which compiles to no condition", () => {
    const { root, unsupported } = parseConditionDraft(undefined);
    expect(unsupported).toBe(false);
    expect(root.parts).toEqual([]);
    expect(compileConditionDraft(root)).toMatchObject({ condition: undefined, problemCount: 0 });
  });

  it("keeps the operand's type as the rule's value kind", () => {
    const kinds = (expr: EdgeCondition["expression"]) =>
      firstRule(parseConditionDraft({ expression: expr }).root).valueKind;
    expect(kinds({ equals: ["x", "f"] })).toBe("text");
    expect(kinds({ equals: [3, "f"] })).toBe("number");
    expect(kinds({ equals: [false, "f"] })).toBe("boolean");
  });

  it.each([
    ["an unknown operator", { expression: { contains: ["a", "b"] } }],
    ["a malformed comparand", { expression: { equals: ["only-one"] } }],
    ["two operator keys in one object", { expression: { equals: [1, "a"], or: [] } }],
    ["no expression", {}],
  ])("reports %s as unsupported rather than guessing", (_name, stored) => {
    expect(parseConditionDraft(stored).unsupported).toBe(true);
  });

  it("collapses a group of one part to that part", () => {
    const root = parseConditionDraft({
      expression: { and: [{ or: [{ equals: [1, "a"] }] }] },
    }).root;
    expect(compileConditionDraft(root).condition).toEqual({ expression: { equals: [1, "a"] } });
  });

  it("trims fields and text values; parses numbers and booleans", () => {
    const rule = (patch: Partial<RuleDraft>): GroupDraft => ({
      kind: "group",
      id: "root",
      join: "and",
      parts: [
        {
          kind: "rule",
          id: "r",
          field: " status ",
          operator: "equals",
          value: " ok ",
          valueKind: "text",
          ...patch,
        },
      ],
    });
    expect(compileConditionDraft(rule({})).condition).toEqual({
      expression: { equals: ["ok", "status"] },
    });
    expect(compileConditionDraft(rule({ value: "2.5", valueKind: "number" })).condition).toEqual({
      expression: { equals: [2.5, "status"] },
    });
    expect(compileConditionDraft(rule({ value: "false", valueKind: "boolean" })).condition).toEqual(
      {
        expression: { equals: [false, "status"] },
      },
    );
  });

  it("lists every unfinished rule and empty nested group as a problem, and stores nothing", () => {
    const root: GroupDraft = {
      kind: "group",
      id: "root",
      join: "and",
      parts: [
        { kind: "rule", id: "r1", field: "", operator: "equals", value: "x", valueKind: "text" },
        {
          kind: "rule",
          id: "r2",
          field: "n",
          operator: "lessThan",
          value: "abc",
          valueKind: "number",
        },
        { kind: "group", id: "g1", join: "or", parts: [] },
      ],
    };
    expect(compileConditionDraft(root)).toEqual({
      condition: undefined,
      problems: { r1: "Pick a field", r2: "Not a number", g1: EMPTY_GROUP_PROBLEM },
      problemCount: 3,
    });
  });
});

describe("ruleProblem", () => {
  const base: RuleDraft = {
    kind: "rule",
    id: "r",
    field: "f",
    operator: "equals",
    value: "v",
    valueKind: "text",
  };
  it("asks for what is missing, field first", () => {
    expect(ruleProblem({ ...base, field: " " })).toBe("Pick a field");
    expect(ruleProblem({ ...base, value: "" })).toBe("Enter a value");
    expect(ruleProblem({ ...base, valueKind: "number", value: "" })).toBe("Enter a number");
    expect(ruleProblem({ ...base, valueKind: "number", value: "12x" })).toBe("Not a number");
    expect(ruleProblem({ ...base, valueKind: "boolean", value: "true" })).toBeUndefined();
    expect(ruleProblem(base)).toBeUndefined();
  });
});

describe("editConditionDraft", () => {
  const start = () =>
    parseConditionDraft({
      expression: { and: [{ equals: ["approved", "status"] }, { equals: ["admin", "role"] }] },
    }).root;

  it("adds a blank rule at the end of a group", () => {
    const root = start();
    const next = editConditionDraft(root, root.id, { type: "addRule" });
    expect(next.parts).toHaveLength(3);
    expect(next.parts[2]).toMatchObject({ kind: "rule", field: "", value: "", valueKind: "text" });
    expect(root.parts).toHaveLength(2); // immutable
  });

  it("adds a nested group that joins the other way, holding one blank rule", () => {
    const root = start();
    const next = editConditionDraft(root, root.id, { type: "addGroup" });
    const group = next.parts[2] as GroupDraft;
    expect(isGroupDraft(group)).toBe(true);
    expect(group.join).toBe("or");
    expect(group.parts).toHaveLength(1);
  });

  it(`does not nest groups deeper than ${MAX_GROUP_DEPTH} below the root`, () => {
    let root = editConditionDraft(start(), start().id, { type: "addRule" });
    root = editConditionDraft(root, root.id, { type: "addGroup" });
    const level1 = root.parts.at(-1) as GroupDraft;
    root = editConditionDraft(root, level1.id, { type: "addGroup" });
    const level2 = (root.parts.at(-1) as GroupDraft).parts.at(-1) as GroupDraft;
    expect(isGroupDraft(level2)).toBe(true);
    const refused = editConditionDraft(root, level2.id, { type: "addGroup" });
    expect(refused).toBe(root);
  });

  it("toggles and sets a group's joiner", () => {
    const root = start();
    expect(editConditionDraft(root, root.id, { type: "toggleJoin" }).join).toBe("or");
    expect(editConditionDraft(root, root.id, { type: "setJoin", join: "or" }).join).toBe("or");
  });

  it("removes a rule but never the root", () => {
    const root = start();
    const next = editConditionDraft(root, root.parts[0]!.id, { type: "remove" });
    expect(next.parts).toHaveLength(1);
    expect(editConditionDraft(root, root.id, { type: "remove" })).toBe(root);
  });

  it("switches a blank or numeric text value to a number when an ordering operator is picked", () => {
    const root = start();
    const id = root.parts[0]!.id;
    const blank = editConditionDraft(root, id, { type: "setRule", patch: { value: "" } });
    expect(
      firstRule(
        editConditionDraft(blank, id, { type: "setRule", patch: { operator: "greaterThan" } }),
      ),
    ).toMatchObject({ operator: "greaterThan", valueKind: "number" });
    // "approved" is not a number: the kind stays text.
    expect(
      firstRule(editConditionDraft(root, id, { type: "setRule", patch: { operator: "lessThan" } })),
    ).toMatchObject({ operator: "lessThan", valueKind: "text" });
  });

  it("gives a boolean a true/false value, and clears it when switching away", () => {
    const root = start();
    const id = root.parts[0]!.id;
    const asBool = editConditionDraft(root, id, {
      type: "setRule",
      patch: { valueKind: "boolean" },
    });
    expect(firstRule(asBool)).toMatchObject({ valueKind: "boolean", value: "true" });
    const asText = editConditionDraft(asBool, id, {
      type: "setRule",
      patch: { valueKind: "text" },
    });
    expect(firstRule(asText)).toMatchObject({ valueKind: "text", value: "" });
  });
});

describe("knownConditionFields", () => {
  it("collects every field the flow's conditions test, sorted and unique", () => {
    const edges = [
      {
        id: "a",
        source: "x",
        target: "y",
        data: { condition: { expression: { equals: ["o", "type"] } } },
      },
      {
        id: "b",
        source: "x",
        target: "y",
        data: {
          condition: {
            expression: {
              and: [{ greaterThan: [1, "amount"] }, { or: [{ equals: ["z", "type"] }] }],
            },
          },
        },
      },
      { id: "c", source: "x", target: "y" },
    ] as FlowEdge[];
    expect(knownConditionFields(edges)).toEqual(["amount", "type"]);
  });
});
