import { useCallback, useState } from "react";
import { useFlow } from "com.db.tws.xsight.flow.client";
import { fetchFlow, FlowFetchError } from "com.db.tws.xsight.flow.fetch";
import type { FlowData } from "com.db.tws.xsight.flow.api";

/** Hoisted so the regex is not recreated on every keystroke. */
const AUTH_HEADER_KEY_RE = /auth|token|key|secret|password/i;

/** Lookup table — exhaustive over `FlowFetchError["kind"]`. */
const ERROR_HINT: Record<FlowFetchError["kind"], (status?: number) => string> = {
  network: () => "Network error — possibly CORS. Check the server's allowed origins.",
  http: (status) => `Server responded with HTTP ${status ?? "—"}.`,
  validation: () => "Server response did not match the FlowDocument schema.",
};

export interface HeaderRow {
  /** Stable id so React preserves DOM identity across reorder/removal. */
  id: string;
  key: string;
  value: string;
}

/** True when the header key looks credential-bearing — used to mask the value input. */
export function isAuthHeaderKey(key: string): boolean {
  return AUTH_HEADER_KEY_RE.test(key);
}

/**
 * `crypto.randomUUID` is unavailable in non-secure contexts (HTTP,
 * file://) and some embedded WebViews. Fall back to a sortable
 * pseudo-random id — playground state is in-memory only, so a
 * collision is harmless.
 */
function uniqueId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `r-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function makeHeaderRow(): HeaderRow {
  return { id: uniqueId(), key: "", value: "" };
}

/** Discriminated status of the server-load lifecycle. */
export type ServerStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string; status?: number };

/**
 * Server-side fetch controls for the playground. Owns the URL and the
 * key/value header rows; on `handleLoad` it calls the flow.fetch package
 * and applies the returned FlowDocument via `useFlow().sendFlowData`,
 * mirroring the example-dropdown path.
 *
 * Optional `fetchImpl` lets tests inject a stub fetch.
 */
export function useServerControls(fetchImpl?: typeof globalThis.fetch) {
  const { sendFlowData } = useFlow();
  const [url, setUrl] = useState("");
  const [headers, setHeaders] = useState<HeaderRow[]>(() => [makeHeaderRow()]);
  const [status, setStatus] = useState<ServerStatus>({ kind: "idle" });
  const [lastLoaded, setLastLoaded] = useState<FlowData | null>(null);

  const setHeaderAt = useCallback((id: string, patch: Partial<Omit<HeaderRow, "id">>) => {
    setHeaders((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }, []);

  const addHeader = useCallback(() => {
    setHeaders((rows) => [...rows, makeHeaderRow()]);
  }, []);

  const removeHeader = useCallback((id: string) => {
    setHeaders((rows) => (rows.length === 1 ? rows : rows.filter((row) => row.id !== id)));
  }, []);

  const handleLoad = useCallback(async () => {
    if (!url.trim()) {
      setStatus({ kind: "error", message: "Enter a server URL" });
      return;
    }
    setStatus({ kind: "loading" });
    try {
      const headerRecord = Object.fromEntries(
        headers.filter((h) => h.key.trim()).map((h) => [h.key.trim(), h.value]),
      );
      const doc = await fetchFlow({
        url: url.trim(),
        headers: Object.keys(headerRecord).length ? headerRecord : undefined,
        fetch: fetchImpl,
      });
      sendFlowData(doc.data, doc.config);
      setLastLoaded(doc.data);
      setStatus({ kind: "success", message: `Loaded ${doc.data.nodes.length} nodes` });
    } catch (err) {
      if (err instanceof FlowFetchError) {
        setStatus({ kind: "error", message: ERROR_HINT[err.kind](err.status), status: err.status });
      } else if (err instanceof DOMException && err.name === "AbortError") {
        // Don't erase the prior success/error context on a cancel.
        setStatus((prev) => (prev.kind === "loading" ? { kind: "idle" } : prev));
      } else {
        setStatus({ kind: "error", message: (err as Error).message });
      }
    }
  }, [url, headers, sendFlowData, fetchImpl]);

  return {
    url,
    setUrl,
    headers,
    setHeaderAt,
    addHeader,
    removeHeader,
    status,
    handleLoad,
    lastLoaded,
  };
}
