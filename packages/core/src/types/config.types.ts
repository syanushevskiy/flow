/**
 * Runtime list of valid ring placement values. The matching `RingType`
 * type lives in `api` (types-only); this constant lives here because
 * runtime values can't ship from a types-only package. Used by
 * `flow-schema`'s zod enum.
 */
export const RING_TYPES = ["outer", "inset"] as const;
