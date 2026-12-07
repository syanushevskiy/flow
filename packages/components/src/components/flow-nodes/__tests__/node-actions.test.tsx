import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { NodeActions, ActionButton, ActionsDropdown } from "../node-actions";

describe("NodeActions (mode-based)", () => {
  it("renders Display in read mode (default)", () => {
    render(<NodeActions />);
    expect(screen.getByLabelText("Display")).toBeInTheDocument();
  });

  it("renders Settings + Link stage in edit mode", () => {
    render(<NodeActions mode="edit" />);
    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.getByLabelText("Link stage")).toBeInTheDocument();
  });

  it("renders Submit + Monitor in submit mode", () => {
    render(<NodeActions mode="submit" />);
    expect(screen.getByLabelText("Submit")).toBeInTheDocument();
    expect(screen.getByLabelText("Monitor")).toBeInTheDocument();
  });

  it("buttons call their handlers", () => {
    const onDisplay = vi.fn();
    const onSettings = vi.fn();
    const onLink = vi.fn();
    const onSubmit = vi.fn();
    const onMonitor = vi.fn();

    const { rerender } = render(<NodeActions mode="read" onDisplayClick={onDisplay} />);
    fireEvent.click(screen.getByLabelText("Display"));
    expect(onDisplay).toHaveBeenCalled();

    rerender(<NodeActions mode="edit" onSettingsClick={onSettings} onLinkStageClick={onLink} />);
    fireEvent.click(screen.getByLabelText("Settings"));
    fireEvent.click(screen.getByLabelText("Link stage"));
    expect(onSettings).toHaveBeenCalled();
    expect(onLink).toHaveBeenCalled();

    rerender(<NodeActions mode="submit" onSubmitClick={onSubmit} onMonitorClick={onMonitor} />);
    fireEvent.click(screen.getByLabelText("Submit"));
    fireEvent.click(screen.getByLabelText("Monitor"));
    expect(onSubmit).toHaveBeenCalled();
    expect(onMonitor).toHaveBeenCalled();
  });

  it("accepts custom className", () => {
    const { container } = render(<NodeActions className="custom-cls" />);
    expect(container.firstElementChild?.className).toContain("custom-cls");
  });
});

describe("NodeActions (customActions)", () => {
  const singleAction = [{ actionId: "run", label: "Run" }];
  const twoActions = [
    { actionId: "run", label: "Run" },
    { actionId: "stop", label: "Stop" },
  ];
  const threeActions = [
    { actionId: "run", label: "Run" },
    { actionId: "stop", label: "Stop" },
    { actionId: "delete", label: "Delete" },
  ];

  it("renders a single ActionButton when given one action", () => {
    render(<NodeActions customActions={singleAction} />);
    expect(screen.getByLabelText("Run")).toBeInTheDocument();
    expect(screen.queryByLabelText("Actions")).not.toBeInTheDocument();
  });

  it("renders two ActionButtons when given two actions", () => {
    render(<NodeActions customActions={twoActions} />);
    expect(screen.getByLabelText("Run")).toBeInTheDocument();
    expect(screen.getByLabelText("Stop")).toBeInTheDocument();
    expect(screen.queryByLabelText("Actions")).not.toBeInTheDocument();
  });

  it("renders one ActionButton + ActionsDropdown when given three or more actions", () => {
    render(<NodeActions customActions={threeActions} />);
    expect(screen.getByLabelText("Run")).toBeInTheDocument();
    expect(screen.getByLabelText("Actions")).toBeInTheDocument();
  });

  it("calls onActionClick with the action id when a custom button is clicked", () => {
    const onActionClick = vi.fn();
    render(<NodeActions customActions={singleAction} onActionClick={onActionClick} />);
    fireEvent.click(screen.getByLabelText("Run"));
    expect(onActionClick).toHaveBeenCalledWith("run");
  });

  it("is safe to click custom actions without onActionClick", () => {
    render(<NodeActions customActions={singleAction} />);
    expect(() => fireEvent.click(screen.getByLabelText("Run"))).not.toThrow();
  });

  it("falls back to mode buttons when customActions is an empty array", () => {
    render(<NodeActions customActions={[]} mode="read" />);
    expect(screen.getByLabelText("Display")).toBeInTheDocument();
  });
});

describe("NodeActions — presses stay off the node", () => {
  // A press that reached the node would select it and open its Properties
  // form, which is drawn above the graph — over the Actions menu.
  const renderInNode = (ui: ReactElement) => {
    const onNodeClick = vi.fn();
    const onNodePointerDown = vi.fn();
    render(
      <div onClick={onNodeClick} onPointerDown={onNodePointerDown}>
        {ui}
      </div>,
    );
    return { onNodeClick, onNodePointerDown };
  };

  it("custom actions, the Actions trigger and its items run without reaching the node", () => {
    const onActionClick = vi.fn();
    const actions = [
      { actionId: "approve", label: "Approve" },
      { actionId: "reject", label: "Reject" },
      { actionId: "escalate", label: "Escalate" },
    ];
    const node = renderInNode(
      <NodeActions customActions={actions} onActionClick={onActionClick} />,
    );
    for (const name of ["Approve", "Actions", "Reject"]) {
      fireEvent.pointerDown(screen.getByLabelText(name));
      fireEvent.click(screen.getByLabelText(name));
    }
    expect(onActionClick.mock.calls).toEqual([["approve"], ["reject"]]);
    expect(node.onNodeClick).not.toHaveBeenCalled();
    expect(node.onNodePointerDown).not.toHaveBeenCalled();
  });

  it("mode buttons run without reaching the node", () => {
    const onSettingsClick = vi.fn();
    const node = renderInNode(<NodeActions mode="edit" onSettingsClick={onSettingsClick} />);
    fireEvent.pointerDown(screen.getByLabelText("Settings"));
    fireEvent.click(screen.getByLabelText("Settings"));
    expect(onSettingsClick).toHaveBeenCalledTimes(1);
    expect(node.onNodeClick).not.toHaveBeenCalled();
    expect(node.onNodePointerDown).not.toHaveBeenCalled();
  });

  it("marks the footer so an open Properties form can close on such a press", () => {
    const { container } = render(<NodeActions mode="read" />);
    expect(container.querySelector("[data-node-actions]")).not.toBeNull();
  });
});

describe("ActionButton", () => {
  it("renders label + fires onClick with actionId", () => {
    const onClick = vi.fn();
    render(<ActionButton action={{ actionId: "x", label: "X" }} onClick={onClick} />);
    fireEvent.click(screen.getByLabelText("X"));
    expect(onClick).toHaveBeenCalledWith("x");
  });

  it("resolves a mapped icon when action.icon is a known name", () => {
    const { container } = render(
      <ActionButton action={{ actionId: "run", label: "Run", icon: "play" }} onClick={() => {}} />,
    );
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders no icon when action.icon is unknown", () => {
    const { container } = render(
      <ActionButton
        action={{ actionId: "run", label: "Run", icon: "not-a-real-icon" }}
        onClick={() => {}}
      />,
    );
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("ActionsDropdown", () => {
  const actions = [
    { actionId: "a", label: "A", icon: "play" },
    { actionId: "b", label: "B" },
  ];

  it("opens on trigger click and lists all actions", () => {
    render(<ActionsDropdown actions={actions} onClick={() => {}} />);
    fireEvent.click(screen.getByLabelText("Actions"));
    expect(screen.getByRole("menuitem", { name: "A" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "B" })).toBeInTheDocument();
  });

  it("calls onClick with actionId and closes on item click", () => {
    const onClick = vi.fn();
    render(<ActionsDropdown actions={actions} onClick={onClick} />);
    fireEvent.click(screen.getByLabelText("Actions"));
    fireEvent.click(screen.getByRole("menuitem", { name: "A" }));
    expect(onClick).toHaveBeenCalledWith("a");
    expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
  });
});
