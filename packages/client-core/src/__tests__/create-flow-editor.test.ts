import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import type { ExecutionState, FlowDocument, FlowEvent } from "com.db.tws.xsight.flow.api";
import {
  createFlowEditor,
  type FlowEditorHandle,
  type FlowEditorOptions,
} from "../create-flow-editor";

const EDITOR_ORIGIN = "https://editor.example.com";
const EDITOR_URL = `${EDITOR_ORIGIN}/xsight-flow/`;

const doc = (title: string): FlowDocument => ({
  data: { nodes: [{ id: "a", type: "regular", title }], edges: [] },
});
const state = (revision: string): ExecutionState => ({ revision, nodes: {} });

let container: HTMLElement;
let editors: FlowEditorHandle[];

function open(overrides: Partial<FlowEditorOptions> = {}): {
  editor: FlowEditorHandle;
  posted: MockInstance;
} {
  const editor = createFlowEditor({
    container,
    src: EDITOR_URL,
    allowedOrigins: [EDITOR_ORIGIN],
    ...overrides,
  });
  editors.push(editor);
  const posted = vi.spyOn(editor.iframe.contentWindow!, "postMessage").mockImplementation(() => {});
  return { editor, posted };
}

/** A message from the editor's iframe (or from `source` / `origin` when given). */
function fromEditor(
  editor: FlowEditorHandle,
  data: unknown,
  {
    origin = EDITOR_ORIGIN,
    source = editor.iframe.contentWindow,
  }: { origin?: string; source?: Window | null } = {},
) {
  window.dispatchEvent(new MessageEvent("message", { data, origin, source }));
}

const loaded = (editor: FlowEditorHandle) =>
  fromEditor(editor, { type: "FLOW_LOADED", payload: { version: "1.2.3" } });

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  editors = [];
});

afterEach(() => {
  editors.forEach((editor) => editor.destroy());
  container.remove();
  vi.restoreAllMocks();
});

describe("createFlowEditor — the iframe", () => {
  it("puts a full-size iframe for the editor into the container", () => {
    const { editor } = open();
    expect(container.firstElementChild).toBe(editor.iframe);
    expect(editor.iframe.src).toBe(EDITOR_URL);
    expect(editor.iframe.title).toBe("Flow Editor");
    expect(editor.iframe.style.width).toBe("100%");
    expect(editor.iframe.style.height).toBe("100%");
  });

  it("takes the iframe's accessible name from `title`", () => {
    const { editor } = open({ title: "Approval flow" });
    expect(editor.iframe.title).toBe("Approval flow");
  });

  it("resolves a relative `src` against the page", () => {
    const { editor } = open({ src: "/xsight-flow/", allowedOrigins: [window.location.origin] });
    expect(editor.iframe.src).toBe(`${window.location.origin}/xsight-flow/`);
  });
});

describe("createFlowEditor — options it refuses", () => {
  it("requires a container and a src", () => {
    expect(() =>
      createFlowEditor({
        container: null as unknown as HTMLElement,
        src: EDITOR_URL,
        allowedOrigins: [EDITOR_ORIGIN],
      }),
    ).toThrow("`container` is required");
    expect(() => createFlowEditor({ container, src: "", allowedOrigins: [EDITOR_ORIGIN] })).toThrow(
      "`src` is required",
    );
  });

  it("refuses an editor served from an origin that is not allowed", () => {
    expect(() =>
      createFlowEditor({
        container,
        src: EDITOR_URL,
        allowedOrigins: ["https://other.example.com"],
      }),
    ).toThrow(`"${EDITOR_ORIGIN}" is not in allowedOrigins`);
  });

  it("trusts nobody when the allowed origins are empty", () => {
    expect(() => createFlowEditor({ container, src: EDITOR_URL, allowedOrigins: [] })).toThrow(
      "is not in allowedOrigins",
    );
    expect(container.childElementCount).toBe(0);
  });
});

describe("createFlowEditor — sending", () => {
  it("holds the latest flow and state until the editor is ready, then sends the flow first", () => {
    const { editor, posted } = open();
    editor.setExecutionState(state("r1"));
    editor.loadFlow(doc("first"));
    editor.loadFlow(doc("second"));
    editor.setExecutionState(state("r2"));
    expect(posted).not.toHaveBeenCalled();

    loaded(editor);

    expect(posted.mock.calls).toEqual([
      [{ type: "FLOW_DATA", payload: doc("second") }, EDITOR_ORIGIN],
      [{ type: "EXECUTION_STATE", payload: state("r2") }, EDITOR_ORIGIN],
    ]);
  });

  it("sends straight away once the editor is ready, in call order", () => {
    const { editor, posted } = open();
    loaded(editor);
    editor.setExecutionState(state("r1"));
    editor.loadFlow(doc("next"));
    expect(posted.mock.calls).toEqual([
      [{ type: "EXECUTION_STATE", payload: state("r1") }, EDITOR_ORIGIN],
      [{ type: "FLOW_DATA", payload: doc("next") }, EDITOR_ORIGIN],
    ]);
  });

  it("sends nothing held when nothing was asked for before the editor was ready", () => {
    const { editor, posted } = open();
    loaded(editor);
    expect(posted).not.toHaveBeenCalled();
  });

  it("does not send the held flow again when the editor reports ready a second time", () => {
    const { editor, posted } = open();
    editor.loadFlow(doc("only"));
    loaded(editor);
    loaded(editor);
    expect(posted).toHaveBeenCalledTimes(1);
  });

  it("skips a send when the iframe has left the page", () => {
    const { editor } = open();
    editor.iframe.remove();
    expect(() => {
      loaded(editor);
      editor.loadFlow(doc("lost"));
    }).not.toThrow();
  });
});

describe("createFlowEditor — ready", () => {
  it("resolves with the editor's version", async () => {
    const { editor } = open();
    loaded(editor);
    await expect(editor.ready).resolves.toEqual({ version: "1.2.3" });
  });

  it("rejects when the editor is destroyed first", async () => {
    const { editor } = open();
    editor.destroy();
    await expect(editor.ready).rejects.toThrow("destroyed before the editor was ready");
  });
});

describe("createFlowEditor — events", () => {
  it("passes the typed payload to `on` handlers and the whole event to `onAny`", () => {
    const { editor } = open();
    const onNode = vi.fn();
    const onEvent = vi.fn();
    editor.on("NODE_ACTION_CLICK", (payload) => onNode(payload.actionId));
    editor.onAny(onEvent);

    const event: FlowEvent = {
      type: "NODE_ACTION_CLICK",
      payload: { nodeId: "a", actionId: "approve" },
    };
    fromEditor(editor, event);

    expect(onNode).toHaveBeenCalledWith("approve");
    expect(onEvent).toHaveBeenCalledWith(event);
  });

  it("calls `on` handlers only for their own type", () => {
    const { editor } = open();
    const onDeleted = vi.fn();
    editor.on("NODE_DELETED", onDeleted);
    fromEditor(editor, { type: "NODE_SELECTED", payload: { nodeId: "a", node: {} } });
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("stops a handler once it is unsubscribed", () => {
    const { editor } = open();
    const onDeleted = vi.fn();
    const onEvent = vi.fn();
    const stopDeleted = editor.on("NODE_DELETED", onDeleted);
    const stopAll = editor.onAny(onEvent);
    stopDeleted();
    stopAll();
    fromEditor(editor, { type: "NODE_DELETED", payload: { nodeId: "a" } });
    expect(onDeleted).not.toHaveBeenCalled();
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("keeps calling the other handlers when one throws", () => {
    const { editor } = open();
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const after = vi.fn();
    editor.on("NODE_DELETED", () => {
      throw new Error("host bug");
    });
    editor.on("NODE_DELETED", after);
    fromEditor(editor, { type: "NODE_DELETED", payload: { nodeId: "a" } });
    expect(after).toHaveBeenCalledWith({ nodeId: "a" });
    expect(report).toHaveBeenCalledWith(
      "createFlowEditor: an event handler threw.",
      expect.any(Error),
    );
  });

  it.each([
    ["another window", { type: "NODE_DELETED", payload: { nodeId: "a" } }, { source: window }],
    [
      "an origin that is not allowed",
      { type: "NODE_DELETED", payload: { nodeId: "a" } },
      { origin: "https://evil.example.com" },
    ],
    ["no data", null, {}],
    ["text", "NODE_DELETED", {}],
    ["a type that is not text", { type: 42, payload: {} }, {}],
    ["an unknown type", { type: "NODE_EXPLODED", payload: {} }, {}],
    ["no payload", { type: "NODE_DELETED" }, {}],
  ])("ignores a message with %s", (_case, data, from) => {
    const { editor } = open();
    const onEvent = vi.fn();
    editor.onAny(onEvent);
    fromEditor(editor, data, from as { origin?: string; source?: Window | null });
    expect(onEvent).not.toHaveBeenCalled();
  });
});

describe('createFlowEditor — allowedOrigins ["*"]', () => {
  it("posts to any origin and accepts events from any origin", () => {
    const { editor, posted } = open({ allowedOrigins: ["*"] });
    const onEvent = vi.fn();
    editor.onAny(onEvent);
    fromEditor(
      editor,
      { type: "FLOW_LOADED", payload: { version: "1" } },
      { origin: "http://localhost:5773" },
    );
    editor.loadFlow(doc("dev"));
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(posted).toHaveBeenCalledWith({ type: "FLOW_DATA", payload: doc("dev") }, "*");
  });
});

describe("createFlowEditor — destroy", () => {
  it("removes the iframe and stops listening", () => {
    const { editor } = open();
    const onEvent = vi.fn();
    editor.onAny(onEvent);
    const source = editor.iframe.contentWindow;
    editor.destroy();
    fromEditor(editor, { type: "NODE_DELETED", payload: { nodeId: "a" } }, { source });
    expect(container.childElementCount).toBe(0);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("drops sends after destroy and is safe to call twice", () => {
    const { editor, posted } = open();
    loaded(editor);
    editor.destroy();
    editor.loadFlow(doc("late"));
    editor.setExecutionState(state("late"));
    expect(() => editor.destroy()).not.toThrow();
    expect(posted).not.toHaveBeenCalled();
  });

  it("leaves `ready` resolved when the editor was ready", async () => {
    const { editor } = open();
    loaded(editor);
    editor.destroy();
    await expect(editor.ready).resolves.toEqual({ version: "1.2.3" });
  });
});
