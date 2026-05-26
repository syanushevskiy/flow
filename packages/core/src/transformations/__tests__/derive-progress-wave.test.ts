import { describe, expect, it } from "vitest";
import {
  deriveProgressWave,
  EMPTY_PROGRESS_WAVE,
  type ProgressWaveEdge,
  type ProgressWaveNode,
} from "../derive-progress-wave";

function node(id: string, status?: string, type?: string): ProgressWaveNode {
  const out: ProgressWaveNode = { id };
  if (status) out.status = status;
  if (type) out.type = type;
  return out;
}

function edge(id: string, source: string, target: string): ProgressWaveEdge {
  return { id, source, target };
}

describe("deriveProgressWave", () => {
  it("returns the empty wave when no node is running", () => {
    const wave = deriveProgressWave(
      [node("a"), node("b", "success"), node("c", "failed")],
      [edge("e", "a", "b")],
    );
    expect(wave).toBe(EMPTY_PROGRESS_WAVE);
  });

  it("never emits an `effectiveStatus` field — derivation is comet-only", () => {
    // The user requirement: derivation must not override node status.
    // Guard against accidental re-introduction of an override map.
    const wave = deriveProgressWave([node("a"), node("b", "running")], [edge("e", "a", "b")]);
    expect((wave as Record<string, unknown>).effectiveStatus).toBeUndefined();
  });

  it("emits timing only for ring-bearing nodes on the path; skips regulars", () => {
    // a (initiation) → b (success) → c (regular) → d (running)
    // Ring-bearing nodes on path: b, d. Edges: e1, e2, e3.
    // Comet slot order: e1, b, e2, e3, d  → 5 slots.
    const wave = deriveProgressWave(
      [
        node("a", undefined, "initiation"),
        node("b", undefined, "success"),
        node("c", undefined, "regular"),
        node("d", "running"),
      ],
      [edge("e1", "a", "b"), edge("e2", "b", "c"), edge("e3", "c", "d")],
    );
    expect(wave.nodeWave.has("a")).toBe(false);
    expect(wave.nodeWave.has("c")).toBe(false);
    expect(wave.nodeWave.get("b")).toBeDefined();
    expect(wave.nodeWave.get("d")).toBeDefined();
    expect(wave.edgeWave.get("e1")).toBeDefined();
    expect(wave.edgeWave.get("e2")).toBeDefined();
    expect(wave.edgeWave.get("e3")).toBeDefined();
  });

  it("prefers the ring-bearing predecessor on a diamond", () => {
    // sending has two preds — enrich (regular) listed first, audit
    // (success) second. The traced path should still go through audit.
    const wave = deriveProgressWave(
      [
        node("start", undefined, "initiation"),
        node("validate", undefined, "success"),
        node("enrich", undefined, "regular"),
        node("audit", undefined, "success"),
        node("sending", "running"),
      ],
      [
        edge("e1", "start", "validate"),
        edge("e-enrich-sending", "enrich", "sending"),
        edge("e-audit-sending", "audit", "sending"),
        edge("e-validate-enrich", "validate", "enrich"),
        edge("e-validate-audit", "validate", "audit"),
      ],
    );
    expect(wave.nodeWave.has("audit")).toBe(true);
    expect(wave.edgeWave.has("e-audit-sending")).toBe(true);
    expect(wave.nodeWave.has("enrich")).toBe(false);
    expect(wave.edgeWave.has("e-enrich-sending")).toBe(false);
  });

  it("infers ring-bearing from registry `type` when status is absent", () => {
    // Common example pattern: `type: "success"` without `status`. The
    // renderer still draws a ring, so derivation should treat the
    // node as ring-bearing.
    const wave = deriveProgressWave(
      [
        { id: "validate", type: "success" },
        { id: "anchor", status: "running" },
      ],
      [edge("e1", "validate", "anchor")],
    );
    expect(wave.nodeWave.has("validate")).toBe(true);
  });

  it("recognises *-inset type variants", () => {
    const wave = deriveProgressWave(
      [
        { id: "validate", type: "success-inset" },
        { id: "anchor", status: "running" },
      ],
      [edge("e1", "validate", "anchor")],
    );
    expect(wave.nodeWave.has("validate")).toBe(true);
  });

  it("handles multiple running anchors as independent paths", () => {
    const wave = deriveProgressWave(
      [
        node("a", undefined, "initiation"),
        node("b", "running"),
        node("c", undefined, "initiation"),
        node("d", "running"),
      ],
      [edge("e1", "a", "b"), edge("e2", "c", "d")],
    );
    expect(wave.nodeWave.size).toBe(2);
    expect(wave.edgeWave.size).toBe(2);
  });

  it("breaks cycles instead of looping forever", () => {
    const wave = deriveProgressWave(
      [
        { id: "a", type: "success" },
        { id: "b", status: "running" },
      ],
      [edge("e1", "b", "a"), edge("e2", "a", "b")],
    );
    expect(wave.nodeWave.size).toBe(2);
    expect(wave.edgeWave.size).toBe(1);
    expect(wave.edgeWave.has("e2")).toBe(true);
  });

  it("reads status from node.data.status when top-level is absent", () => {
    const wave = deriveProgressWave(
      [{ id: "a" }, { id: "b", data: { status: "running" } }],
      [edge("e1", "a", "b")],
    );
    expect(wave.nodeWave.has("b")).toBe(true);
  });

  it("falls back to empty maps when path count exceeds maxAnimatedPaths", () => {
    const nodes: ProgressWaveNode[] = [];
    const edges: ProgressWaveEdge[] = [];
    for (let i = 0; i < 20; i++) {
      nodes.push(node(`src-${i}`));
      nodes.push(node(`run-${i}`, "running"));
      edges.push(edge(`e-${i}`, `src-${i}`, `run-${i}`));
    }
    const wave = deriveProgressWave(nodes, edges, { maxAnimatedPaths: 12 });
    expect(wave.nodeWave.size).toBe(0);
    expect(wave.edgeWave.size).toBe(0);
  });

  it("respects baseCycle override", () => {
    const wave = deriveProgressWave(
      [
        { id: "a", type: "success" },
        { id: "b", status: "running" },
      ],
      [edge("e1", "a", "b")],
      { baseCycle: 3 },
    );
    expect(wave.nodeWave.get("a")?.cycle).toBe(3);
    expect(wave.nodeWave.get("b")?.cycle).toBe(3);
  });

  it("anchor with no incoming edges is a one-slot path", () => {
    const wave = deriveProgressWave([node("only", "running")], []);
    expect(wave.nodeWave.size).toBe(1);
    expect(wave.edgeWave.size).toBe(0);
    expect(wave.nodeWave.get("only")).toEqual({ offset: 0, segment: 1, cycle: 6 });
  });
});
