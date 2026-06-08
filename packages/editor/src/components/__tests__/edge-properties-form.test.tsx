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
  it("shows a single Label row populated with the edge's label", () => {
    renderForm(makeEdge());
    const rows = screen.getAllByTestId("property-row");
    expect(rows).toHaveLength(1);
    expect(rows[0].getAttribute("data-source")).toBe("edge:label");
    expect(within(rows[0]).getByText("Label")).toBeInTheDocument();
    expect((within(rows[0]).getByLabelText("Value") as HTMLInputElement).value).toBe("Approve");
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
      ["edge:label", "data:raw"],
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

  it("shows the condition as a read-only CEL 'Condition' field, not a raw data row", () => {
    renderForm(makeEdge({ data: { condition } }));
    const sources = screen.getAllByTestId("property-row").map((r) => r.getAttribute("data-source"));
    expect(sources).toEqual(["edge:label", "edge:condition"]);

    const condRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("Condition"))!;
    const input = within(condRow).getByLabelText("Value") as HTMLInputElement;
    expect(input.value).toBe('status == "approved" && role == "admin"');
    // read-only even though the form is in edit mode
    expect(input.disabled).toBe(true);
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
