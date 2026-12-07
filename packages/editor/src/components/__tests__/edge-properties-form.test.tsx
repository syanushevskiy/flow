import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { FlowEdge, FlowEvent } from "com.db.tws.xsight.flow.api";
import { EdgePropertiesForm } from "../properties-form";
import { EditorContext } from "../../providers/editor.provider";
import { flowState, resetFlow } from "../../stores/flow.store";

function makeEdge(overrides: Partial<FlowEdge> = {}): FlowEdge {
  return { id: "e1", source: "a", target: "b", type: "animated", label: "Approve", ...overrides };
}

function renderForm(edge: FlowEdge, mode: "edit" | "display" = "edit", sendEvent = vi.fn()) {
  flowState.edges = [edge];
  render(
    <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent }}>
      <EdgePropertiesForm edge={edge} mode={mode} />
    </EditorContext.Provider>,
  );
  return { sendEvent };
}

beforeEach(() => {
  resetFlow();
});

describe("EdgePropertiesForm", () => {
  it("shows the Label row populated with the edge's label, then the Condition builder", () => {
    renderForm(makeEdge());
    const rows = screen.getAllByTestId("property-row");
    expect(rows.map((r) => r.getAttribute("data-source"))).toEqual([
      "edge:label",
      "edge:condition",
    ]);
    expect(within(rows[0]).getByText("Label")).toBeInTheDocument();
    expect((within(rows[0]).getByLabelText("Value") as HTMLInputElement).value).toBe("Approve");
    // No condition yet: the builder says the edge is always taken.
    expect(within(rows[1]).getByTestId("condition-empty")).toHaveTextContent(
      "No condition — this edge is always taken.",
    );
  });

  it("on save: updates the store and emits EDGE_UPDATED with the new edge", () => {
    const { sendEvent } = renderForm(makeEdge());
    fireEvent.change(screen.getByLabelText("Value"), { target: { value: "Needs Review" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(flowState.edges.find((e) => e.id === "e1")!.label).toBe("Needs Review");

    expect(sendEvent).toHaveBeenCalledTimes(1);
    const event = sendEvent.mock.calls[0][0] as FlowEvent<"EDGE_UPDATED">;
    expect(event.type).toBe("EDGE_UPDATED");
    expect(event.payload.edgeId).toBe("e1");
    expect(event.payload.edge.label).toBe("Needs Review");
  });

  it("clearing the label drops it (empty string → undefined)", () => {
    const { sendEvent } = renderForm(makeEdge());
    fireEvent.change(screen.getByLabelText("Value"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(flowState.edges.find((e) => e.id === "e1")!.label).toBeUndefined();
    const event = sendEvent.mock.calls[0][0] as FlowEvent<"EDGE_UPDATED">;
    expect(event.payload.edge.label).toBeUndefined();
  });

  it("display mode: the input is disabled and there is no Save button", () => {
    renderForm(makeEdge(), "display");
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    expect((screen.getByLabelText("Value") as HTMLInputElement).disabled).toBe(true);
  });

  it("does not emit when no edge matches the id (defensive)", () => {
    const sendEvent = vi.fn();
    render(
      <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent }}>
        <EdgePropertiesForm edge={makeEdge({ id: "ghost" })} mode="edit" />
      </EditorContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(sendEvent).not.toHaveBeenCalled();
  });
});

describe("EdgePropertiesForm — dynamic data", () => {
  it("surfaces edge data as rows (struct + raw) after the Label row", () => {
    renderForm(
      makeEdge({
        data: {
          region: { label: "Region", value: "EU", type: "text" },
          weight: 5,
          urgent: false,
        },
      }),
    );
    const rows = screen.getAllByTestId("property-row");
    expect(rows.map((r) => r.getAttribute("data-source"))).toEqual([
      "edge:label",
      "edge:condition",
      "data:struct",
      "data:raw",
      "data:raw",
    ]);
    // Struct row shows its own label; raw rows show their key + inferred type.
    expect(screen.getByText("Region")).toBeInTheDocument();
    const weightRow = rows.find((r) => within(r).queryByText("weight"))!;
    expect(within(weightRow).getByText("number")).toBeInTheDocument();
    const urgentRow = rows.find((r) => within(r).queryByText("urgent"))!;
    expect(within(urgentRow).getByText("boolean")).toBeInTheDocument();
  });

  it("on save: edited data round-trips into the store and EDGE_UPDATED", () => {
    const { sendEvent } = renderForm(
      makeEdge({
        data: { region: { label: "Region", value: "EU", type: "text" }, weight: 5 },
      }),
    );
    const regionRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("Region"))!;
    fireEvent.change(within(regionRow).getByLabelText("Value"), { target: { value: "US" } });
    const weightRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("weight"))!;
    fireEvent.change(within(weightRow).getByLabelText("Value"), { target: { value: "42" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const stored = flowState.edges.find((e) => e.id === "e1")!;
    // struct round-trips with its wrapper; raw `weight` is coerced to a number.
    expect(stored.data).toMatchObject({
      region: { label: "Region", value: "US", type: "text" },
      weight: 42,
    });
    const event = sendEvent.mock.calls[0][0] as FlowEvent<"EDGE_UPDATED">;
    expect(event.payload.edge.data).toMatchObject({ region: { value: "US" }, weight: 42 });
  });

  it("hides reserved `routing` and preserves it untouched on save", () => {
    renderForm(makeEdge({ data: { weight: 5, routing: { mode: "ORTHOGONAL", sections: [] } } }));
    // routing is not surfaced as an editable row…
    expect(screen.getAllByTestId("property-row").map((r) => r.getAttribute("data-source"))).toEqual(
      ["edge:label", "edge:condition", "data:raw"],
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    // …but it survives the save untouched.
    expect(flowState.edges.find((e) => e.id === "e1")!.data).toMatchObject({
      weight: 5,
      routing: { mode: "ORTHOGONAL", sections: [] },
    });
  });
});

describe("EdgePropertiesForm — structured condition", () => {
  const condition = {
    expression: {
      and: [
        { equals: ["approved", "status"] as [string, string] },
        { equals: ["admin", "role"] as [string, string] },
      ],
    },
  };

  it("shows the condition in the builder, not as a raw data row", () => {
    renderForm(makeEdge({ data: { condition } }));
    const sources = screen.getAllByTestId("property-row").map((r) => r.getAttribute("data-source"));
    expect(sources).toEqual(["edge:label", "edge:condition"]);

    expect(screen.getAllByTestId("condition-rule")).toHaveLength(2);
    expect(screen.getByTestId("condition-cel")).toHaveTextContent(
      'status == "approved" && role == "admin"',
    );
  });

  it("preserves the structured condition untouched when the edge is saved", () => {
    const { sendEvent } = renderForm(makeEdge({ data: { condition } }));
    const labelRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("Label"))!;
    fireEvent.change(within(labelRow).getByLabelText("Value"), { target: { value: "Approved!" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const stored = flowState.edges.find((e) => e.id === "e1")!;
    expect(stored.label).toBe("Approved!");
    expect(stored.data).toMatchObject({ condition });
    const event = sendEvent.mock.calls[0][0] as FlowEvent<"EDGE_UPDATED">;
    expect(event.payload.edge.data).toMatchObject({ condition });
  });

  it("coexists with editable raw data alongside the condition", () => {
    renderForm(makeEdge({ data: { condition, retries: 2 } }));
    expect(screen.getAllByTestId("property-row").map((r) => r.getAttribute("data-source"))).toEqual(
      ["edge:label", "edge:condition", "data:raw"],
    );
  });
});

describe("EdgePropertiesForm — EDGE_UPDATED changes", () => {
  const rowByLabel = (label: string) =>
    screen.getAllByTestId("property-row").find((r) => within(r).queryByText(label))!;
  const setValue = (label: string, value: string) =>
    fireEvent.change(within(rowByLabel(label)).getByLabelText("Value"), { target: { value } });
  const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
  const changesOf = (sendEvent: ReturnType<typeof vi.fn>) =>
    (sendEvent.mock.calls[0][0] as FlowEvent<"EDGE_UPDATED">).payload.changes;

  it("reports a renamed label", () => {
    const { sendEvent } = renderForm(makeEdge());
    setValue("Label", "Needs Review");
    save();
    expect(changesOf(sendEvent)).toEqual([
      { field: "label", label: "Label", previous: "Approve", value: "Needs Review" },
    ]);
  });

  it("reports a cleared label as unset", () => {
    const { sendEvent } = renderForm(makeEdge());
    setValue("Label", "");
    save();
    expect(changesOf(sendEvent)).toEqual([
      { field: "label", label: "Label", previous: "Approve", value: undefined },
    ]);
  });

  it("reports edited data alongside the label, in form order", () => {
    const { sendEvent } = renderForm(makeEdge({ data: { retries: 2 } }));
    setValue("retries", "5");
    setValue("Label", "Retry");
    save();
    expect(changesOf(sendEvent)).toEqual([
      { field: "label", label: "Label", previous: "Approve", value: "Retry" },
      { field: "data", key: "retries", label: "retries", previous: 2, value: 5 },
    ]);
  });

  it("reports a cleared condition in a payload the host can receive", () => {
    // The form gets the edge from a render snapshot, whose nested objects are
    // tracking proxies — postMessage's structured clone throws on those.
    const condition = { expression: { equals: ["order", "type"] as [string, string] } };
    const { sendEvent } = renderForm(makeEdge({ data: { condition: new Proxy(condition, {}) } }));
    fireEvent.click(screen.getByRole("button", { name: "Clear condition" }));
    save();
    expect(changesOf(sendEvent)).toEqual([
      {
        field: "data",
        key: "condition",
        label: "Condition",
        previous: condition,
        value: undefined,
      },
    ]);
    expect(() => structuredClone(sendEvent.mock.calls[0][0])).not.toThrow();
  });

  it("never reports an untouched condition or the hidden routing", () => {
    const condition = { expression: { equals: ["approved", "status"] as [string, string] } };
    const { sendEvent } = renderForm(
      makeEdge({ data: { condition, routing: { mode: "ORTHOGONAL", sections: [] } } }),
    );
    save();
    expect(changesOf(sendEvent)).toEqual([]);
  });
});
