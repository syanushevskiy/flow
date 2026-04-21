import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleAuditService, type AuditEvent } from "../audit.service";

describe("ConsoleAuditService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("log writes to console.info", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const svc = new ConsoleAuditService();
    const event: AuditEvent = {
      action: "FLOW_LOADED",
      category: "data",
      timestamp: Date.now(),
      metadata: { version: "0.0.1" },
    };
    svc.log(event);
    expect(info).toHaveBeenCalledWith("[Audit]", event.action, event.category, event.metadata);
  });

  it("flush resolves without throwing", async () => {
    const svc = new ConsoleAuditService();
    svc.log({ action: "X", category: "auth", timestamp: 1 });
    await expect(svc.flush()).resolves.toBeUndefined();
  });
});
