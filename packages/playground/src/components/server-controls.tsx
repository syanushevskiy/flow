import { useServerControls, isAuthHeaderKey } from "../hooks/use-server-controls";

/**
 * Server fetch panel. Lets the playground user point at an HTTP endpoint,
 * supply arbitrary header rows (e.g. `Authorization: Basic ...`), and load
 * the returned FlowDocument into the editor — same path as picking an
 * example from the dropdown.
 *
 * Renders as a side panel to the right of `PlaygroundControls`. Collapse
 * is handled at the toolbar level (`HostControlsToolbar` in `App.tsx`),
 * which hides the entire host-controls row.
 *
 * Header values whose key matches `auth|token|key|secret|password` are
 * masked. **Playground only** — do not paste production credentials.
 */
export function ServerControls() {
  const {
    url,
    setUrl,
    headers,
    setHeaderAt,
    addHeader,
    removeHeader,
    status,
    handleLoad,
    lastLoaded,
  } = useServerControls();

  const isLoading = status.kind === "loading";

  return (
    <section
      style={{
        flex: 1,
        minWidth: 0,
        padding: 16,
        borderLeft: "1px solid #e5e7eb",
        background: "#fafafa",
        fontFamily: "system-ui, sans-serif",
      }}
      aria-label="Server controls"
    >
      <h3 style={{ margin: "0 0 4px", fontSize: 14 }}>Load From Server</h3>
      <p style={{ margin: "0 0 8px", fontSize: 11, color: "#9ca3af" }}>
        Playground only — do not paste production credentials.
      </p>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/api/flow"
          aria-label="Server URL"
          style={{
            flex: 1,
            padding: "6px 10px",
            borderRadius: 6,
            border: "1px solid #d1d5db",
            fontSize: 13,
          }}
        />
        <button
          onClick={handleLoad}
          disabled={isLoading}
          aria-label="Load Flow"
          style={{
            padding: "6px 14px",
            background: "#16a34a",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: isLoading ? "wait" : "pointer",
            fontSize: 13,
            opacity: isLoading ? 0.6 : 1,
          }}
        >
          {isLoading ? "Loading…" : "Load Flow"}
        </button>
      </div>

      <fieldset
        style={{
          border: "1px solid #e5e7eb",
          borderRadius: 6,
          padding: 8,
          marginBottom: 8,
        }}
      >
        <legend style={{ fontSize: 12, color: "#6b7280", padding: "0 4px" }}>Headers</legend>
        {headers.map((row, i) => (
          <div
            key={row.id}
            style={{ display: "flex", gap: 6, marginBottom: 4, alignItems: "center" }}
          >
            <input
              type="text"
              value={row.key}
              onChange={(e) => setHeaderAt(row.id, { key: e.target.value })}
              placeholder="Header name"
              aria-label={`Header ${i + 1} name`}
              style={{
                flex: 1,
                padding: "4px 8px",
                fontSize: 12,
                border: "1px solid #d1d5db",
                borderRadius: 4,
              }}
            />
            <input
              type={isAuthHeaderKey(row.key) ? "password" : "text"}
              value={row.value}
              onChange={(e) => setHeaderAt(row.id, { value: e.target.value })}
              placeholder="value"
              aria-label={`Header ${i + 1} value`}
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              style={{
                flex: 2,
                padding: "4px 8px",
                fontSize: 12,
                border: "1px solid #d1d5db",
                borderRadius: 4,
              }}
            />
            <button
              onClick={() => removeHeader(row.id)}
              disabled={headers.length === 1}
              aria-label={`Remove header ${i + 1}`}
              style={{
                padding: "2px 8px",
                fontSize: 12,
                background: "transparent",
                border: "1px solid #d1d5db",
                borderRadius: 4,
                cursor: headers.length === 1 ? "not-allowed" : "pointer",
              }}
            >
              ×
            </button>
          </div>
        ))}
        <button
          onClick={addHeader}
          aria-label="Add header"
          style={{
            marginTop: 4,
            padding: "4px 10px",
            fontSize: 12,
            background: "transparent",
            border: "1px dashed #d1d5db",
            borderRadius: 4,
            cursor: "pointer",
          }}
        >
          + Add header
        </button>
      </fieldset>

      {status.kind === "error" ? (
        <p role="alert" style={{ margin: "4px 0", fontSize: 12, color: "#b91c1c" }}>
          {status.message}
        </p>
      ) : null}
      {status.kind === "success" ? (
        <p style={{ margin: "4px 0", fontSize: 12, color: "#15803d" }}>{status.message}</p>
      ) : null}

      {lastLoaded ? (
        <details style={{ marginTop: 8 }}>
          <summary style={{ fontSize: 12, cursor: "pointer", color: "#6b7280" }}>
            Last loaded data
          </summary>
          <pre
            style={{
              marginTop: 4,
              fontSize: 11,
              background: "#f3f4f6",
              padding: 8,
              borderRadius: 4,
              overflow: "auto",
              maxHeight: 120,
            }}
          >
            {JSON.stringify(lastLoaded, null, 2)}
          </pre>
        </details>
      ) : null}
    </section>
  );
}
