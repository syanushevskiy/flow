/**
 * Editor configuration that the host can pass alongside a {@link FlowDocument}.
 *
 * Lives here in `api` so the contract is type-only. The matching runtime
 * value list `RING_TYPES` (the `"outer" | "inset"` enum used by the zod
 * schema) lives in `core` because constants are runtime, not types.
 */

export interface ToolbarConfig {
  [key: string]: unknown;
}

/** Ring placement type: `"outer"` (default gap) or `"inset"` (hugs the node border). */
export type RingType = "outer" | "inset";

/** Layout flow direction. */
export type FlowDirection = "horizontal" | "vertical";

/** ELK edge-routing strategy. Mirrors `EdgeRouting` from {@link ./edge-routing.types}. */
export type FlowEdgeRouting = "ORTHOGONAL" | "POLYLINE" | "SPLINES";

export interface FlowConfig {
  theme?: string;
  /** When `true`, the editor renders in dark mode. */
  darkMode?: boolean;
  /** Global ring placement type applied to all status ring nodes. */
  ringType?: RingType;
  /** Initial layout direction. */
  direction?: FlowDirection;
  /** Initial edge-routing strategy. */
  edgeRouting?: FlowEdgeRouting;
  /**
   * When `false`, the editor suppresses the animated "comet" particles
   * that travel along running rings and progress-wave edges. The static
   * ring stroke + status colour still render. Defaults to `true` — flip
   * to `false` for large flows where SMIL/WAAPI animation cost is the
   * bottleneck (see the 10× stress test).
   */
  cometAnimation?: boolean;
  readOnly?: boolean;
  toolbar?: ToolbarConfig;
}
