import { useState } from "react";
import { FlowProvider, FlowEditor, useFlow } from "com.db.tws.xsight.flow.client";
import { allExamples } from "com.db.tws.xsight.flow.data-examples";
import type { FlowData } from "com.db.tws.xsight.flow.api";

function PlaygroundControls() {
  const { sendFlowData, lastEvent, isReady } = useFlow();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lastSent, setLastSent] = useState<FlowData | null>(null);

  const handleSend = () => {
    const example = allExamples[selectedIndex];
    sendFlowData(example.data);
    setLastSent(example.data);
  };

  return (
    <div
      style={{
        padding: 16,
        borderBottom: "1px solid #e5e7eb",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h2 style={{ margin: "0 0 8px" }}>Playground Controls (Host Side)</h2>
      <p style={{ margin: "0 0 8px", fontSize: 14, color: "#6b7280" }}>
        Editor ready: <strong>{isReady ? "Yes" : "No"}</strong>
      </p>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <select
          value={selectedIndex}
          onChange={(e) => setSelectedIndex(Number(e.target.value))}
          style={{
            padding: "8px 12px",
            borderRadius: 6,
            border: "1px solid #d1d5db",
            fontSize: 14,
          }}
          aria-label="Select example"
        >
          {allExamples.map((ex, i) => (
            <option key={ex.name} value={i}>
              {ex.name}
            </option>
          ))}
        </select>
        <button
          onClick={handleSend}
          disabled={!isReady}
          style={{
            padding: "8px 16px",
            background: "#2563eb",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: isReady ? "pointer" : "not-allowed",
            fontSize: 14,
            opacity: isReady ? 1 : 0.5,
          }}
        >
          Send
        </button>
      </div>
      <p style={{ margin: "0 0 4px", fontSize: 12, color: "#9ca3af" }}>
        {allExamples[selectedIndex].description}
      </p>
      {lastSent && (
        <details style={{ marginTop: 8 }}>
          <summary style={{ fontSize: 12, cursor: "pointer", color: "#6b7280" }}>
            Last sent data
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
            {JSON.stringify(lastSent, null, 2)}
          </pre>
        </details>
      )}
      {lastEvent && (
        <pre
          style={{
            marginTop: 8,
            fontSize: 12,
            background: "#f3f4f6",
            padding: 8,
            borderRadius: 4,
            overflow: "auto",
            maxHeight: 120,
          }}
        >
          Last event: {JSON.stringify(lastEvent, null, 2)}
        </pre>
      )}
    </div>
  );
}

export function App() {
  return (
    <FlowProvider allowedOrigins={["http://localhost:5773", "http://localhost:5774"]}>
      <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        <PlaygroundControls />
        <FlowEditor src="http://localhost:5773/xsight-flow/" style={{ flex: 1 }} />
      </div>
    </FlowProvider>
  );
}
