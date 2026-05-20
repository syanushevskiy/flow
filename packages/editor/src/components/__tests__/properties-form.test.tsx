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

function renderWithEditor(node: FixedLayoutNode, sendEvent = vi.fn()) {
  flowState.nodes = [node];
  render(
    <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent }}>
      <PropertiesForm node={node} />
    </EditorContext.Provider>,
  );
  return { sendEvent };
}

beforeEach(() => {
  resetEditor();
  resetFlow();
});

describe("PropertiesForm", () => {
  it("initialises inputs from the node's title, subtitle, and description", () => {
    renderWithEditor(makeNode());
    expect(screen.getByLabelText("Title")).toHaveValue("Node 1");
    expect(screen.getByLabelText("Subtitle")).toHaveValue("Sub");
    expect(screen.getByLabelText("Description")).toHaveValue("Desc");
  });

  it("renders only non-reserved data keys as entries", () => {
    renderWithEditor(makeNode());
    const entries = screen.getAllByTestId("data-entry");
    expect(entries).toHaveLength(2);
    const labels = entries
      .map((e) => within(e).getByLabelText("Label"))
      .map((i) => (i as HTMLInputElement).value);
    expect(labels).toEqual(expect.arrayContaining(["region", "weight"]));
    expect(labels).not.toContain("title");
  });

  it("adds a new data entry when the add button is clicked", () => {
    renderWithEditor(makeNode({ data: {} }));
    expect(screen.queryAllByTestId("data-entry")).toHaveLength(0);
    fireEvent.click(screen.getByLabelText("Add data entry"));
    expect(screen.getAllByTestId("data-entry")).toHaveLength(1);
  });

  it("removes a data entry when its trash button is clicked", () => {
    renderWithEditor(makeNode({ data: { only: "x" } }));
    expect(screen.getAllByTestId("data-entry")).toHaveLength(1);
    fireEvent.click(screen.getByLabelText("Remove data entry"));
    expect(screen.queryAllByTestId("data-entry")).toHaveLength(0);
  });

  it("on save: updates the store and emits NODE_UPDATED with the new node", () => {
    const { sendEvent } = renderWithEditor(makeNode({ data: { region: "EU" } }));

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Renamed" } });
    fireEvent.change(screen.getByLabelText("Subtitle"), { target: { value: "New sub" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "New desc" } });

    const entry = screen.getByTestId("data-entry");
    fireEvent.change(within(entry).getByLabelText("Value"), { target: { value: "US" } });

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const stored = flowState.nodes.find((n) => n.id === "n1")!;
    expect(stored.title).toBe("Renamed");
    expect(stored.subTitle).toBe("New sub");
    expect(stored.description).toBe("New desc");
    expect(stored.data).toMatchObject({
      title: "Renamed",
      subTitle: "New sub",
      description: "New desc",
      region: "US",
    });

    expect(sendEvent).toHaveBeenCalledTimes(1);
    const event = sendEvent.mock.calls[0][0] as FlowEvent<"NODE_UPDATED">;
    expect(event.type).toBe("NODE_UPDATED");
    expect(event.payload.nodeId).toBe("n1");
    expect(event.payload.node.title).toBe("Renamed");
    expect(event.payload.node.data).toMatchObject({ region: "US" });
  });

  it("coerces value by selected type", () => {
    const { sendEvent } = renderWithEditor(makeNode({ data: {} }));

    fireEvent.click(screen.getByLabelText("Add data entry"));
    const entry = screen.getByTestId("data-entry");
    fireEvent.change(within(entry).getByLabelText("Label"), { target: { value: "count" } });
    fireEvent.change(within(entry).getByLabelText("Type"), { target: { value: "number" } });
    fireEvent.change(within(entry).getByLabelText("Value"), { target: { value: "42" } });

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const event = sendEvent.mock.calls[0][0] as FlowEvent<"NODE_UPDATED">;
    expect(event.payload.node.data).toMatchObject({ count: 42 });
  });

  it("does not emit when no node matches the id (defensive)", () => {
    const sendEvent = vi.fn();
    const node = makeNode({ id: "ghost" });
    // Do NOT put the node into flowState — simulates a stale selection.
    render(
      <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent }}>
        <PropertiesForm node={node} />
      </EditorContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(sendEvent).not.toHaveBeenCalled();
  });
});
