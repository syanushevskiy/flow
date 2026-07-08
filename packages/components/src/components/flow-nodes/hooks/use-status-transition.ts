import { useRef } from "react";
import type { NodeStatusCount } from "com.db.tws.xsight.flow.api";

export interface StatusTransition<T> {
  /** The value one distinct step ago; `undefined` on the very first render. */
  previous: T | undefined;
  /**
   * `false` on the very first render, then `true` on every render from the
   * first distinct change onward — it never flips back to `false` (once the
   * ref advances, `previous` and `value` are always distinct). It is a "has
   * ever changed since mount" latch, NOT a per-tick pulse. Consumers derive a
   * specific one-shot signal from it and control replay by keying/mounting
   * the animated element (see {@link useStatusTransition}).
   */
  changed: boolean;
}

/**
 * Tracks the previous value of `value` for one-shot change animations.
 *
 * Deliberately a render-time, idempotent ref update rather than the usual
 * `useEffect`-writes-the-ref pattern. Two reasons:
 *
 *  1. **Idempotent → StrictMode-safe.** Re-running the body with the same
 *     `value` (React's double-invoke, or any unrelated re-render) is a
 *     no-op — the ref only advances when `value` actually differs. No
 *     effect, no extra render.
 *  2. **Sticky `changed`.** The `useEffect` variant makes `changed` true
 *     for exactly one commit (the effect then catches the ref up), so a
 *     flash element rendered on `changed` would be torn down by the next
 *     unrelated re-render — cutting a 600ms animation short. Here `changed`
 *     latches true from the first change and stays true, so an element
 *     conditionally rendered on it is never torn down mid-animation by an
 *     unrelated re-render. Because the latch never clears, the animated
 *     element must be keyed on (or conditionally mounted from) the value to
 *     replay across consecutive changes — a bare `changed` gate would mount
 *     once and never re-fire. `BaseNode` does both: it keys the flash rect on
 *     `status` and only mounts it while the status is `failed`.
 */
export function useStatusTransition<T>(value: T): StatusTransition<T> {
  const ref = useRef<{ prev: T; cur: T; init: boolean }>({ prev: value, cur: value, init: true });
  if (!Object.is(ref.current.cur, value)) {
    ref.current = { prev: ref.current.cur, cur: value, init: false };
  }
  const { prev, init } = ref.current;
  return {
    previous: init ? undefined : prev,
    changed: !init && !Object.is(prev, value),
  };
}

const countMap = (counts: readonly NodeStatusCount[]): Map<string, number> =>
  new Map(counts.map((c) => [c.status, c.count]));

/** Order-independent identity of a counts snapshot — a re-send of the same
 * counts in a different order must never masquerade as a change. */
const countSignature = (counts: readonly NodeStatusCount[]): string =>
  counts
    .map((c) => `${c.status}:${c.count}`)
    .sort()
    .join("|");

/**
 * The set of statuses whose count differs from the previous distinct
 * snapshot — i.e. exactly the segments that should flash on this tick.
 *
 * The FIRST render's behaviour is the caller's call via `appeared`: the
 * component using this hook typically mounts *with* data (the chip only
 * exists once counts arrive), so it cannot tell a cold page-load of an
 * in-progress run (a state — stay calm, like the ring does) from a live
 * acquisition (an update — flash everything in). An always-mounted parent
 * can (see `BaseNode`), and passes the verdict down. After the first
 * render only segments whose count actually moved flash; unrelated
 * re-renders and order-only re-sends move nothing.
 *
 * Same render-time idempotent discipline as {@link useStatusTransition}:
 * the (order-independent) signature guards recomputation, so StrictMode
 * double-invoke and re-renders never fabricate or lose a change.
 */
export function useChangedCounts(
  counts: readonly NodeStatusCount[],
  appeared = false,
): ReadonlySet<string> {
  const sig = countSignature(counts);
  const ref = useRef<{ sig: string; map: Map<string, number>; changed: Set<string> } | null>(null);
  if (ref.current === null) {
    ref.current = {
      sig,
      map: countMap(counts),
      // Live acquisition → every present status flashes in; cold load → calm.
      changed: appeared ? new Set(counts.map((c) => c.status)) : new Set(),
    };
  } else if (ref.current.sig !== sig) {
    const map = countMap(counts);
    const changed = new Set<string>();
    for (const [status, count] of map) {
      if (ref.current.map.get(status) !== count) changed.add(status);
    }
    ref.current = { sig, map, changed };
  }
  return ref.current.changed;
}
