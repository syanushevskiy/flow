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
   * When `false`, nothing on the canvas moves on its own: no progress
   * wave on running rings and the edges leading to them, no marching
   * dashes on edges, no one-shot ring effects. Rings and edges still
   * render in their status colours. Defaults to `true` — flip to `false`
   * for large flows where animation cost is the bottleneck (see the 10×
   * stress test).
   *
   * The name is historical: the progress wave began as a "comet" of
   * particles. The toolbar calls it the wave animation.
   */
  cometAnimation?: boolean;
  /**
   * How big the progress wave is drawn, as a multiple of its designed
   * size: `1` (the default, shown as 100% in the middle of the toolbar
   * slider) is the designed swell, `0.5` half as thick and long, `1.5`
   * half as much again. Values outside `0.5`–`1.5` are clamped. Has no
   * effect while {@link cometAnimation} is `false`.
   */
  waveSize?: number;
  readOnly?: boolean;
  toolbar?: ToolbarConfig;
}
