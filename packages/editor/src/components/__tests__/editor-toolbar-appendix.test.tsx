import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditorToolbar } from "../editor-toolbar";
import { EditorContext, type EditorContextValue } from "../../providers/editor.provider";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow } from "../../stores/flow.store";
import { uiPrefsState } from "../../stores/ui-prefs.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
});

function renderToolbar() {
  const ctx: EditorContextValue = { receiver: null, lastMessage: null, sendEvent: vi.fn() };
  return render(
    <EditorContext.Provider value={ctx}>
      <EditorToolbar />
    </EditorContext.Provider>,
  );
}

describe("EditorToolbar — Appendix toggle", () => {
  it("renders an 'Appendix' toggle button", () => {
    renderToolbar();
    expect(screen.getByLabelText("Appendix")).toBeInTheDocument();
  });

  it("starts with aria-pressed=false (matches default ui-prefs.showAppendix)", () => {
    renderToolbar();
    expect(screen.getByLabelText("Appendix")).toHaveAttribute("aria-pressed", "false");
  });

  it("clicking flips ui-prefs.showAppendix on", () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Appendix"));
    expect(uiPrefsState.showAppendix).toBe(true);
  });

  it("clicking again flips it off", () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Appendix"));
    fireEvent.click(screen.getByLabelText("Appendix"));
    expect(uiPrefsState.showAppendix).toBe(false);
  });

  it("aria-pressed updates when the store changes", async () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Appendix"));
    // valtio propagates via microtask + React re-render — wait for the
    // attribute to settle rather than asserting synchronously.
    await waitFor(() =>
      expect(screen.getByLabelText("Appendix")).toHaveAttribute("aria-pressed", "true"),
    );
  });
});
