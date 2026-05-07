import { describe, expect, it, vi } from "vitest";
import type { FlowDocument } from "com.db.tws.xsight.flow.api";
import { fetchFlow, FlowFetchError, basicAuth } from "../index";

/** Minimal valid envelope used across happy-path tests. */
const validDoc: FlowDocument = {
  data: {
    kind: "hierarchy",
    nodes: [{ id: "root", type: "regular", title: "Root", data: {} }],
  },
};

const validDocWithConfig: FlowDocument = {
  data: validDoc.data,
  config: { darkMode: true },
};

/** Builds a fake `Response` carrying a JSON body. */
function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("fetchFlow", () => {
  it("returns the parsed FlowDocument on a 200 response with a valid body", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(validDoc));
    const doc = await fetchFlow({ url: "https://example.test/flow", fetch: fetchImpl });
    expect(doc.data.kind).toBe("hierarchy");
    expect(doc.data.nodes[0].id).toBe("root");
  });

  it("round-trips when config is present", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(validDocWithConfig));
    const doc = await fetchFlow({ url: "https://example.test/flow", fetch: fetchImpl });
    expect(doc.config).toEqual({ darkMode: true });
  });

  it("round-trips when config is absent", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(validDoc));
    const doc = await fetchFlow({ url: "https://example.test/flow", fetch: fetchImpl });
    expect(doc.config).toBeUndefined();
  });

  it("forwards caller headers and signal to fetch", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(validDoc));
    const controller = new AbortController();
    await fetchFlow({
      url: "https://example.test/flow",
      headers: { Authorization: "Bearer token", "X-Tenant": "acme" },
      signal: controller.signal,
      fetch: fetchImpl,
    });
    expect(fetchImpl).toHaveBeenCalledWith("https://example.test/flow", {
      headers: { Authorization: "Bearer token", "X-Tenant": "acme" },
      signal: controller.signal,
    });
  });

  it("throws FlowFetchError(http) with status on a non-2xx response", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("forbidden", { status: 403 }));
    await expect(fetchFlow({ url: "https://x", fetch: fetchImpl })).rejects.toMatchObject({
      kind: "http",
      status: 403,
    });
  });

  it("throws FlowFetchError(network) when fetch rejects with a non-abort error", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("offline"));
    const err = await fetchFlow({ url: "https://x", fetch: fetchImpl }).catch((e) => e);
    expect(err).toBeInstanceOf(FlowFetchError);
    expect((err as FlowFetchError).kind).toBe("network");
  });

  it("re-throws AbortError when the signal aborts", async () => {
    const abortErr = new DOMException("aborted", "AbortError");
    const fetchImpl = vi.fn().mockRejectedValue(abortErr);
    const err = await fetchFlow({ url: "https://x", fetch: fetchImpl }).catch((e) => e);
    expect(err).toBe(abortErr);
  });

  it("throws FlowFetchError(validation) on a malformed JSON body", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response("not-json", { status: 200, headers: { "content-type": "application/json" } }),
      );
    const err = await fetchFlow({ url: "https://x", fetch: fetchImpl }).catch((e) => e);
    expect(err).toBeInstanceOf(FlowFetchError);
    expect((err as FlowFetchError).kind).toBe("validation");
  });

  it("throws FlowFetchError(validation) when the response does not match the FlowDocument schema", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(jsonResponse({ data: { kind: "bogus", nodes: [] } }));
    const err = await fetchFlow({ url: "https://x", fetch: fetchImpl }).catch((e) => e);
    expect(err).toBeInstanceOf(FlowFetchError);
    expect((err as FlowFetchError).kind).toBe("validation");
  });
});

describe("basicAuth", () => {
  it("returns a 'Basic <base64>' header value", () => {
    expect(basicAuth("alice", "secret")).toBe(`Basic ${btoa("alice:secret")}`);
  });

  it("plugs into a fetchFlow call as an Authorization header", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(validDoc));
    await fetchFlow({
      url: "https://x",
      headers: { Authorization: basicAuth("u", "p") },
      fetch: fetchImpl,
    });
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toMatch(/^Basic /);
  });
});
