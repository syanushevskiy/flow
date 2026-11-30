import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { EdgeCondition, FlowEdge, FlowEvent } from "com.db.tws.xsight.flow.api";
import { EdgePropertiesForm } from "../properties-form";
import { EditorContext } from "../../providers/editor.provider";
import { flowState, resetFlow } from "../../stores/flow.store";

/**
 * The condition builder inside the edge properties form: what it shows for
 * a stored condition, how each control edits the draft, what Save stores
 * and reports, and how it refuses an unfinished rule.
 */

const AUTHORIZED: EdgeCondition = {
  expression: { and: [{ equals: ["approved", "status"] }, { equals: ["admin", "role"] }] },
};

function makeEdge(overrides: Partial<FlowEdge> = {}): FlowEdge {
  return { id: "e1", source: "a", target: "b", type: "animated", label: "Approve", ...overrides };
}

function renderForm(
  edge: FlowEdge,
  { mode = "edit", others = [] }: { mode?: "edit" | "display"; others?: FlowEdge[] } = {},
) {
  const sendEvent = vi.fn();
  const onSaved = vi.fn();
  flowState.edges = [edge, ...others];
  render(
    <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent }}>
      <EdgePropertiesForm edge={edge} mode={mode} layout="stacked" onSaved={onSaved} />
    </EditorContext.Provider>,
  );
  return { sendEvent, onSaved };
}

const rules = () => screen.getAllByTestId("condition-rule");
const rule = (n: string) => screen.getByRole("group", { name: `Rule ${n}` });
const setField = (n: string, value: string) =>
  fireEvent.change(screen.getByLabelText(`Field of rule ${n}`), { target: { value } });
const setValue = (n: string, value: string) =>
  fireEvent.change(screen.getByLabelText(`Value of rule ${n}`), { target: { value } });
const setOperator = (n: string, value: string) =>
  fireEvent.change(screen.getByLabelText(`Operator of rule ${n}`), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const save = () => click("Save");
const storedCondition = () => flowState.edges.find((e) => e.id === "e1")!.data?.condition;
const lastEvent = (sendEvent: ReturnType<typeof vi.fn>) =>
  sendEvent.mock.calls.at(-1)?.[0] as FlowEvent<"EDGE_UPDATED"> | undefined;

beforeEach(() => {
  resetFlow();
});

describe("ConditionBuilder — showing a stored condition", () => {
  it("shows one card per rule with its field, operator and value", () => {
    renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    expect(rules()).toHaveLength(2);
    expect(within(rule("1")).getByLabelText("Field of rule 1")).toHaveValue("status");
    expect(within(rule("1")).getByLabelText("Operator of rule 1")).toHaveValue("equals");
    expect(within(rule("1")).getByLabelText("Value of rule 1")).toHaveValue("approved");
    expect(within(rule("2")).getByLabelText("Field of rule 2")).toHaveValue("role");
    expect(screen.getByTestId("condition-rule-count")).toHaveTextContent("2 rules");
  });

  it("reads the condition back as a sentence and as CEL", () => {
    renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    expect(screen.getByTestId("condition-sentence")).toHaveTextContent(
      'status is "approved" and role is "admin"',
    );
    expect(screen.getByTestId("condition-cel")).toHaveTextContent(
      'status == "approved" && role == "admin"',
    );
  });

  it("reads as one line: when, the rules in order, the joiner between them", () => {
    renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    const line = screen.getByTestId("condition-expression");
    // The line's own items, in reading order: "when", rule 1, the AND pill, rule 2.
    const items = [...line.children].map(
      (el) => el.getAttribute("data-testid") ?? el.textContent?.trim(),
    );
    expect(items.slice(0, 4)).toEqual([
      "when",
      "condition-rule",
      "condition-joiner",
      "condition-rule",
    ]);
    expect(screen.getByTestId("condition-joiner")).toHaveTextContent("and");
  });

  it("puts a nested group between parentheses, inline with the rest", () => {
    renderForm(
      makeEdge({
        data: {
          condition: {
            expression: {
              and: [
                { greaterThanOrEquals: [100, "amount"] },
                { or: [{ equals: ["gold", "tier"] }, { equals: [true, "vip"] }] },
              ],
            },
          },
        },
      }),
    );
    const group = screen.getByTestId("condition-group");
    expect(group.parentElement).toBe(screen.getByTestId("condition-expression"));
    const parts = [...group.children].map(
      (el) => el.getAttribute("data-testid") ?? el.textContent?.trim(),
    );
    expect(parts.slice(0, 5)).toEqual([
      "(",
      "condition-rule",
      "condition-joiner",
      "condition-rule",
      expect.any(String),
    ]);
    expect(parts).toContain(")");
    expect(within(group).getByTestId("condition-joiner")).toHaveTextContent("or");
  });

  it("operators read as words, so a rule reads as a phrase", () => {
    renderForm(
      makeEdge({ data: { condition: { expression: { greaterThanOrEquals: [100, "amount"] } } } }),
    );
    const operator = screen.getByLabelText("Operator of rule 1") as HTMLSelectElement;
    expect(operator.selectedOptions[0]?.textContent).toBe("at least");
    expect([...operator.options].map((o) => o.textContent)).toEqual([
      "is",
      "is not",
      "greater than",
      "at least",
      "less than",
      "at most",
    ]);
  });

  it("offers the fields other edges' conditions already test", () => {
    const other = makeEdge({
      id: "e2",
      data: { condition: { expression: { greaterThan: [100, "amount"] } } },
    });
    renderForm(makeEdge(), { others: [other] });
    const list = document.querySelector("datalist")!;
    expect([...list.querySelectorAll("option")].map((o) => o.value)).toEqual(["amount"]);
  });

  it("keeps a condition it cannot edit exactly as it is", () => {
    const odd = { expression: { contains: ["x", "tags"] } };
    const { sendEvent } = renderForm(makeEdge({ data: { condition: odd } }));
    expect(screen.getByTestId("condition-unsupported")).toBeInTheDocument();
    save();
    expect(storedCondition()).toEqual(odd);
    expect(lastEvent(sendEvent)!.payload.changes).toEqual([]);
  });
});

describe("ConditionBuilder — building a condition", () => {
  it("adds a first rule to an edge without a condition and saves it as a bare comparison", () => {
    const { onSaved } = renderForm(makeEdge());
    click("Add rule");
    setField("1", "type");
    setValue("1", "order");
    expect(screen.getByTestId("condition-sentence")).toHaveTextContent('type is "order"');
    save();
    expect(storedCondition()).toEqual({ expression: { equals: ["order", "type"] } });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("pressing the joiner switches the whole group from and to or", () => {
    renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    click("Joined by and; switch to or");
    expect(screen.getByTestId("condition-cel")).toHaveTextContent(
      'status == "approved" || role == "admin"',
    );
    save();
    expect(storedCondition()).toEqual({ expression: { or: AUTHORIZED.expression.and } });
  });

  it("a rule added to a group joins it with the group's joiner", () => {
    renderForm(
      makeEdge({ data: { condition: { expression: { or: AUTHORIZED.expression.and } } } }),
    );
    click("Add rule");
    expect(screen.getAllByTestId("condition-joiner").map((j) => j.textContent)).toEqual([
      "or",
      "or",
    ]);
  });

  it("a nested group joins the other way and is parenthesised", () => {
    renderForm(
      makeEdge({ data: { condition: { expression: { greaterThanOrEquals: [100, "amount"] } } } }),
    );
    click("Add group");
    const group = screen.getByTestId("condition-group");
    expect(group).toHaveAttribute("data-join", "or");
    setField("2.1", "tier");
    setValue("2.1", "gold");
    click("Add rule to group 2");
    setField("2.2", "vip");
    fireEvent.click(screen.getByRole("button", { name: /^Rule 2\.2 compares text/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Rule 2\.2 compares number/ }));
    expect(screen.getByTestId("condition-sentence")).toHaveTextContent(
      'amount is at least 100 and (tier is "gold" or vip is true)',
    );
    save();
    expect(storedCondition()).toEqual({
      expression: {
        and: [
          { greaterThanOrEquals: [100, "amount"] },
          { or: [{ equals: ["gold", "tier"] }, { equals: [true, "vip"] }] },
        ],
      },
    });
  });

  it("picking an ordering operator on a blank value compares a number", () => {
    renderForm(makeEdge());
    click("Add rule");
    setField("1", "amount");
    setOperator("1", "greaterThanOrEquals");
    expect(within(rule("1")).getByRole("button", { name: /compares number/ })).toHaveTextContent(
      "123",
    );
    setValue("1", "100");
    save();
    expect(storedCondition()).toEqual({ expression: { greaterThanOrEquals: [100, "amount"] } });
  });

  it("removing a rule renumbers the rest", () => {
    renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    click("Remove rule 1");
    expect(rules()).toHaveLength(1);
    expect(screen.getByLabelText("Field of rule 1")).toHaveValue("role");
  });

  it("Clear removes the condition: the edge is always taken again", () => {
    const { sendEvent } = renderForm(makeEdge({ data: { condition: AUTHORIZED, retries: 2 } }));
    click("Clear condition");
    expect(screen.getByTestId("condition-empty")).toBeInTheDocument();
    save();
    const stored = flowState.edges.find((e) => e.id === "e1")!;
    expect(stored.data).toEqual({ retries: 2 });
    expect(lastEvent(sendEvent)!.payload.changes).toEqual([
      {
        field: "data",
        key: "condition",
        label: "Condition",
        previous: AUTHORIZED,
        value: undefined,
      },
    ]);
  });
});

describe("ConditionBuilder — what Save does", () => {
  it("reports the changed condition with its previous and new AST", () => {
    const { sendEvent } = renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    setValue("2", "owner");
    save();
    const next = {
      expression: { and: [{ equals: ["approved", "status"] }, { equals: ["owner", "role"] }] },
    };
    expect(lastEvent(sendEvent)!.payload.changes).toEqual([
      { field: "data", key: "condition", label: "Condition", previous: AUTHORIZED, value: next },
    ]);
  });

  it("refuses to save an unfinished rule: nothing stored, no event, the form stays open", () => {
    const { sendEvent, onSaved } = renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    click("Add rule");
    save();
    expect(onSaved).not.toHaveBeenCalled();
    expect(sendEvent).not.toHaveBeenCalled();
    expect(storedCondition()).toEqual(AUTHORIZED);
    // Every problem is shown, the first field is focused, and the preview says why.
    expect(within(rule("3")).getByTestId("condition-problem")).toHaveTextContent("Pick a field");
    expect(screen.getByLabelText("Field of rule 3")).toHaveAttribute("aria-invalid", "true");
    expect(document.activeElement).toBe(screen.getByLabelText("Field of rule 3"));
    expect(screen.getByRole("alert")).toHaveTextContent("Fix the highlighted field");
  });

  it("does not nag about a rule still being filled in, but flags a typed mistake at once", () => {
    renderForm(makeEdge());
    click("Add rule");
    expect(screen.queryByTestId("condition-problem")).not.toBeInTheDocument();
    expect(screen.getByTestId("condition-preview")).toHaveTextContent(
      "Complete every rule to preview the condition.",
    );
    setField("1", "amount");
    setOperator("1", "lessThan");
    setValue("1", "lots");
    expect(screen.getByTestId("condition-problem")).toHaveTextContent("Not a number");
  });

  it("an empty nested group is a problem Save points at", () => {
    const { onSaved } = renderForm(makeEdge({ data: { condition: AUTHORIZED } }));
    click("Add group");
    click("Remove rule 3.1");
    save();
    expect(onSaved).not.toHaveBeenCalled();
    expect(
      within(screen.getByTestId("condition-group")).getByTestId("condition-problem"),
    ).toHaveTextContent("Add a rule to this group, or remove it");
  });
});

describe("ConditionBuilder — read-only (view mode)", () => {
  it("shows the rules with every control disabled and nothing to add, remove or clear", () => {
    renderForm(makeEdge({ data: { condition: AUTHORIZED } }), { mode: "display" });
    expect(screen.getByTestId("condition-builder")).toHaveAttribute("data-readonly", "true");
    expect(screen.getByLabelText("Field of rule 1")).toBeDisabled();
    expect(screen.getByLabelText("Operator of rule 1")).toBeDisabled();
    expect(screen.getByLabelText("Value of rule 1")).toBeDisabled();
    // The joiner is shown, but as text — not a button that switches it.
    expect(screen.getByTestId("condition-joiner").tagName).toBe("SPAN");
    for (const name of [
      "Add rule",
      "Add group",
      "Clear condition",
      "Remove rule 1",
      "Joined by and; switch to or",
      "Save",
    ]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(screen.getByTestId("condition-cel")).toHaveTextContent(
      'status == "approved" && role == "admin"',
    );
  });
});
