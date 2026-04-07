import { describe, it, expect } from "vitest";
import type {
  FlowEvent,
  NodeSettingsClickPayload,
  NodeLinkStageClickPayload,
  NodeClosePayload,
} from "./events";

describe("FlowEvent types", () => {
  it("allows NODE_SETTINGS_CLICK event", () => {
    const event: FlowEvent<"NODE_SETTINGS_CLICK"> = {
      type: "NODE_SETTINGS_CLICK",
      payload: { nodeId: "node-1" },
    };

    expect(event.type).toBe("NODE_SETTINGS_CLICK");
    expect(event.payload.nodeId).toBe("node-1");
  });

  it("allows NODE_LINK_STAGE_CLICK event", () => {
    const event: FlowEvent<"NODE_LINK_STAGE_CLICK"> = {
      type: "NODE_LINK_STAGE_CLICK",
      payload: { nodeId: "node-2" },
    };

    expect(event.type).toBe("NODE_LINK_STAGE_CLICK");
    expect(event.payload.nodeId).toBe("node-2");
  });

  it("allows NODE_CLOSE event", () => {
    const event: FlowEvent<"NODE_CLOSE"> = {
      type: "NODE_CLOSE",
      payload: { nodeId: "node-3" },
    };

    expect(event.type).toBe("NODE_CLOSE");
    expect(event.payload.nodeId).toBe("node-3");
  });

  it("payload types are correctly shaped", () => {
    const settingsPayload: NodeSettingsClickPayload = { nodeId: "a" };
    const linkStagePayload: NodeLinkStageClickPayload = { nodeId: "b" };
    const closePayload: NodeClosePayload = { nodeId: "c" };

    expect(settingsPayload).toEqual({ nodeId: "a" });
    expect(linkStagePayload).toEqual({ nodeId: "b" });
    expect(closePayload).toEqual({ nodeId: "c" });
  });
});
