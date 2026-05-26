/**
 * Status a flow node's ring can advertise. Drives both the colour of
 * the static ring stroke and the comet animation (running anchors
 * seed a progress wave back to the source).
 */
export type RingStatus = "success" | "running" | "failed";

/**
 * Timing for one segment of a coordinated progress wave — the same
 * (offset, segment, cycle) triple the SMIL implementation used to
 * carry in `data`. Today these values are derived by
 * `deriveProgressWave` from the graph structure; no host ever writes
 * them on the wire.
 *
 *  - `offset` — fraction `[0, 1]` of the cycle at which this segment
 *    becomes visible (the comet head enters it).
 *  - `segment` — fraction `[0, 1]` the comet head spends inside this
 *    segment per cycle.
 *  - `cycle` — total duration in seconds of one full wave loop.
 *  - `tailCount` — optional override for the tail particle count
 *    (default lives in the renderer).
 */
export interface RingWaveData {
  offset: number;
  segment: number;
  cycle: number;
  tailCount?: number;
}
