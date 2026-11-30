import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { FixedLayoutNode, FlowEvent } from "com.db.tws.xsight.flow.api";
import { PropertiesForm } from "../properties-form";
import { EditorContext } from "../../providers/editor.provider";
import { resetEditor } from "../../stores/reset-editor";
import { flowState, resetFlow } from "../../stores/flow.store";

function makeNode(overrides: Partial<FixedLayoutNode> = {}): FixedLayoutNode {
  return {
    id: "n1",
    type: "regular",
    title: "Node 1",
    subTitle: "Sub",
    description: "Desc",
    position: { x: 0, y: 0 },
    data: { region: "EU", weight: 3, title: "Node 1" },
    ...overrides,
  };
}

function renderForm(node: FixedLayoutNode, mode: "edit" | "display" = "edit", sendEvent = vi.fn()) {
  flowState.nodes = [node];
  render(
    <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent }}>
      <PropertiesForm node={node} mode={mode} />
    </EditorContext.Provider>,
  );
  return { sendEvent };
}

beforeEach(() => {
  resetEditor();
  resetFlow();
});

describe("PropertiesForm — common", () => {
  it("shows title, subtitle, description as the first three rows", () => {
    renderForm(makeNode());
    const rows = screen.getAllByTestId("property-row");
    expect(
      rows.slice(0, 3).map((r) => within(r).getByText(/Title|Subtitle|Description/).textContent),
    ).toEqual(["Title", "Subtitle", "Description"]);
  });

  it("renders only non-reserved data keys as rows", () => {
    renderForm(makeNode());
    // Top-level 3 + data:region + data:weight, NOT data:title (reserved)
    const rows = screen.getAllByTestId("property-row");
    const sources = rows.map((r) => r.getAttribute("data-source"));
    expect(sources).toEqual([
      "top:title",
      "top:subTitle",
      "top:description",
      "data:raw",
      "data:raw",
    ]);
  });

  it("displays each entry's type as a read-only badge", () => {
    renderForm(makeNode({ data: { region: "EU", weight: 3, on: true } }));
    const rows = screen.getAllByTestId("property-row");
    // Find the "weight" row by its label and verify its type badge
    const weightRow = rows.find((r) => within(r).queryByText("weight"));
    expect(weightRow).toBeDefined();
    expect(within(weightRow!).getByText("number")).toBeInTheDocument();
    const onRow = rows.find((r) => within(r).queryByText("on"));
    expect(onRow).toBeDefined();
    expect(within(onRow!).getByText("boolean")).toBeInTheDocument();
  });

  it("does not render add or remove buttons (users cannot add fields)", () => {
    renderForm(makeNode());
    expect(screen.queryByLabelText("Add data entry")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Remove data entry")).not.toBeInTheDocument();
  });

  it("AppendixEntry-shaped data ({label,value,type}) is rendered with its own label and type", () => {
    renderForm(
      makeNode({
        data: {
          id: { label: "Action ID", value: "trigger.api", type: "text" },
          sql: { label: "SQL Query", value: "SELECT 1\nFROM t;", type: "sql" },
        },
      }),
    );
    expect(screen.getByText("Action ID")).toBeInTheDocument();
    expect(screen.getByText("SQL Query")).toBeInTheDocument();
    // The "sql" entry's type badge — disambiguate from the SELECT keyword
    // in the textarea by looking inside the row, not the textarea.
    const sqlRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("SQL Query"));
    expect(within(sqlRow!).getByText("sql")).toBeInTheDocument();
  });

  it("renders pre/sql values as a monospace textarea that preserves whitespace", () => {
    renderForm(
      makeNode({
        data: {
          sql: { label: "SQL Query", value: "SELECT *\n  FROM t;", type: "sql" },
        },
      }),
    );
    const sqlRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("SQL Query"));
    const textarea = within(sqlRow!).getByLabelText("Value") as HTMLTextAreaElement;
    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea.className).toContain("font-mono");
    expect(textarea.className).toContain("whitespace-pre");
    expect(textarea.value).toBe("SELECT *\n  FROM t;");
  });
});

describe("PropertiesForm — edit mode", () => {
  it("on save: updates the store and emits NODE_UPDATED with the new node", () => {
    const { sendEvent } = renderForm(makeNode({ data: { region: "EU" } }));

    // Title is the first row's value input
    const rows = screen.getAllByTestId("property-row");
    const titleRow = rows.find((r) => r.getAttribute("data-source") === "top:title")!;
    fireEvent.change(within(titleRow).getByLabelText("Value"), { target: { value: "Renamed" } });

    const subtitleRow = rows.find((r) => r.getAttribute("data-source") === "top:subTitle")!;
    fireEvent.change(within(subtitleRow).getByLabelText("Value"), {
      target: { value: "New sub" },
    });

    const descRow = rows.find((r) => r.getAttribute("data-source") === "top:description")!;
    fireEvent.change(within(descRow).getByLabelText("Value"), { target: { value: "New desc" } });

    const regionRow = rows.find((r) => within(r).queryByText("region"))!;
    fireEvent.change(within(regionRow).getByLabelText("Value"), { target: { value: "US" } });

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const stored = flowState.nodes.find((n) => n.id === "n1")!;
    expect(stored.title).toBe("Renamed");
    expect(stored.subTitle).toBe("New sub");
    expect(stored.description).toBe("New desc");
    expect(stored.data).toMatchObject({ region: "US" });

    expect(sendEvent).toHaveBeenCalledTimes(1);
    const event = sendEvent.mock.calls[0][0] as FlowEvent<"NODE_UPDATED">;
    expect(event.payload.nodeId).toBe("n1");
    expect(event.payload.node.title).toBe("Renamed");
  });

  it("structured AppendixEntry data is rewrapped on save (label/type preserved)", () => {
    const { sendEvent } = renderForm(
      makeNode({
        data: {
          id: { label: "Action ID", value: "v1", type: "text" },
        },
      }),
    );
    const idRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("Action ID"))!;
    fireEvent.change(within(idRow).getByLabelText("Value"), { target: { value: "v2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const event = sendEvent.mock.calls[0][0] as FlowEvent<"NODE_UPDATED">;
    expect(event.payload.node.data).toMatchObject({
      id: { label: "Action ID", value: "v2", type: "text" },
    });
  });

  it("coerces raw values by their inferred type on save", () => {
    const { sendEvent } = renderForm(makeNode({ data: { count: 5 } }));
    const countRow = screen
      .getAllByTestId("property-row")
      .find((r) => within(r).queryByText("count"))!;
    fireEvent.change(within(countRow).getByLabelText("Value"), { target: { value: "42" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const event = sendEvent.mock.calls[0][0] as FlowEvent<"NODE_UPDATED">;
    expect(event.payload.node.data).toMatchObject({ count: 42 });
  });

  describe("NODE_UPDATED changes", () => {
    const rowBySource = (source: string) =>
      screen.getAllByTestId("property-row").find((r) => r.getAttribute("data-source") === source)!;
    const rowByLabel = (label: string) =>
      screen.getAllByTestId("property-row").find((r) => within(r).queryByText(label))!;
    const setValue = (row: HTMLElement, value: string) =>
      fireEvent.change(within(row).getByLabelText("Value"), { target: { value } });
    const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const changesOf = (sendEvent: ReturnType<typeof vi.fn>) =>
      (sendEvent.mock.calls[0][0] as FlowEvent<"NODE_UPDATED">).payload.changes;

    it("reports exactly the changed fields, previous → value, in form order", () => {
      const { sendEvent } = renderForm(makeNode({ data: { region: "EU", weight: 3 } }));
      setValue(rowByLabel("region"), "US");
      setValue(rowBySource("top:title"), "Renamed");
      save();
      expect(changesOf(sendEvent)).toEqual([
        { field: "title", label: "Title", previous: "Node 1", value: "Renamed" },
        { field: "data", key: "region", label: "region", previous: "EU", value: "US" },
      ]);
    });

    it("reports typed values for typed data (a number stays a number)", () => {
      const { sendEvent } = renderForm(makeNode({ data: { weight: 3 } }));
      setValue(rowByLabel("weight"), "42");
      save();
      expect(changesOf(sendEvent)).toEqual([
        { field: "data", key: "weight", label: "weight", previous: 3, value: 42 },
      ]);
    });

    it("reports a structured entry's value, not its wrapper", () => {
      const { sendEvent } = renderForm(
        makeNode({ data: { id: { label: "Action ID", value: "v1", type: "text" } } }),
      );
      setValue(rowByLabel("Action ID"), "v2");
      save();
      expect(changesOf(sendEvent)).toEqual([
        { field: "data", key: "id", label: "Action ID", previous: "v1", value: "v2" },
      ]);
    });

    it("reports a cleared subtitle as unset", () => {
      const { sendEvent } = renderForm(makeNode({ subTitle: "Sub" }));
      setValue(rowBySource("top:subTitle"), "");
      save();
      expect(changesOf(sendEvent)).toEqual([
        { field: "subTitle", label: "Subtitle", previous: "Sub", value: undefined },
      ]);
    });

    it("reports nothing for a save without edits", () => {
      const { sendEvent } = renderForm(makeNode());
      save();
      expect(sendEvent).toHaveBeenCalledTimes(1);
      expect(changesOf(sendEvent)).toEqual([]);
    });

    it("reports nothing for a field retyped to its original value", () => {
      const { sendEvent } = renderForm(makeNode());
      setValue(rowBySource("top:title"), "Changed");
      setValue(rowBySource("top:title"), "Node 1");
      save();
      expect(changesOf(sendEvent)).toEqual([]);
    });

    it("keeps an untouched object-valued data entry verbatim and does not report it", () => {
      const limits = { min: 1, max: 9 };
      const { sendEvent } = renderForm(makeNode({ data: { limits, region: "EU" } }));
      setValue(rowByLabel("region"), "US");
      save();
      // The text round-trip would have turned it into a JSON string.
      expect(flowState.nodes.find((n) => n.id === "n1")!.data).toMatchObject({ limits });
      expect(changesOf(sendEvent).map((c) => c.key)).toEqual(["region"]);
    });

    it("sends a plain, postMessage-cloneable node", () => {
      const { sendEvent } = renderForm(makeNode());
      setValue(rowBySource("top:title"), "Renamed");
      save();
      const { payload } = sendEvent.mock.calls[0][0] as FlowEvent<"NODE_UPDATED">;
      // structuredClone throws DataCloneError on a valtio proxy anywhere inside.
      expect(() => structuredClone(payload)).not.toThrow();
    });
  });

  it("pins Save outside the scrollable rows region so it stays visible", () => {
    renderForm(makeNode());
    const save = screen.getByRole("button", { name: "Save" });
    // The property rows live in a scrollable region; Save is a sibling footer
    // OUTSIDE it, so a long property list scrolls while Save stays pinned and
    // reachable. If Save were inside the scroll region it would drop below the
    // fold when the list overflows.
    const scrollRegion = document.querySelector(".overflow-y-auto");
    expect(scrollRegion).not.toBeNull();
    expect(scrollRegion!.contains(save)).toBe(false);
    // ...and the rows ARE inside the scroll region.
    const row = screen.getAllByTestId("property-row")[0];
    expect(scrollRegion!.contains(row)).toBe(true);
  });

  it("does not emit when no node matches the id (defensive)", () => {
    const sendEvent = vi.fn();
    const node = makeNode({ id: "ghost" });
    render(
      <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent }}>
        <PropertiesForm node={node} mode="edit" />
      </EditorContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(sendEvent).not.toHaveBeenCalled();
  });
});

describe("PropertiesForm — display mode", () => {
  it("disables every input and hides the Save button", () => {
    renderForm(makeNode(), "display");
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    const valueInputs = screen.getAllByLabelText("Value");
    expect(valueInputs.length).toBeGreaterThan(0);
    for (const el of valueInputs) {
      // Both `<input disabled>` and `<textarea disabled>` set the disabled
      // property; `<select disabled>` does the same.
      expect((el as HTMLInputElement).disabled).toBe(true);
    }
  });

  it("still shows title/subtitle/description and all data rows", () => {
    renderForm(makeNode(), "display");
    const sources = screen.getAllByTestId("property-row").map((r) => r.getAttribute("data-source"));
    expect(sources).toEqual([
      "top:title",
      "top:subTitle",
      "top:description",
      "data:raw",
      "data:raw",
    ]);
  });
});
