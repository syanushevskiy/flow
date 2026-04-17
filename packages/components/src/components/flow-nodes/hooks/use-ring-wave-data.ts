import type { RingWaveData } from "../status-ring";

/** Type-safe accessor for untyped React Flow node `data` bag. */
function field<T>(data: Record<string, unknown>, key: string): T | undefined {
  return data[key] as T | undefined;
}

export function useRingWaveData(
  data: Record<string, unknown>,
  hasRingWave?: boolean,
): RingWaveData | undefined {
  if (!hasRingWave || typeof data.ringWaveOffset !== "number") return undefined;
  return {
    offset: field<number>(data, "ringWaveOffset")!,
    segment: field<number>(data, "ringWaveSegment")!,
    cycle: field<number>(data, "ringWaveCycle")!,
    tailCount: field<number>(data, "ringWaveTailCount"),
  };
}
