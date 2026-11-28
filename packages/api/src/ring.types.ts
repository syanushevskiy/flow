/**
 * Status a flow node's ring can advertise. Drives both the colour of
 * the static ring stroke and the progress wave (running anchors seed a
 * wave back to the source).
 */
export type RingStatus = "success" | "running" | "failed";

/**
 * When the progress wave is on one ring or edge, in seconds. Derived by
 * `deriveProgressWave` from the graph structure; no host ever writes
 * these values on the wire.
 *
 *  - `start` — when the wavefront enters the line.
 *  - `duration` — how long it needs to reach the far end.
 *  - `cycle` — how often it enters again.
 *
 * The same three numbers describe a ring the wave crosses and a running
 * ring it keeps circling: a lap is a crossing that starts again the
 * moment it ends, so there `cycle` equals `duration` (one lap) and
 * `start` is the moment the wave lands on the ring.
 */
export interface WaveTiming {
  start: number;
  duration: number;
  cycle: number;
}
