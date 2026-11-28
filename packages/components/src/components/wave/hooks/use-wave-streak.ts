import { useEffect, useId, useRef } from "react";
import type { WaveTiming } from "com.db.tws.xsight.flow.api";
import { WAVE_SIZE, clampWaveSize } from "com.db.tws.xsight.flow.core";
import { useFlowRenderPrefs } from "../../flow-render-prefs-context";
import { onWaveFrame } from "../wave-clock";
import {
  WAVE_HALO_BLUR,
  WAVE_LAYERS,
  WAVE_LENGTH_SECONDS,
  WAVE_MAX_LAP_SHARE,
  type WaveLayerId,
} from "../wave.constants";
import { layerWidth, swellOutline, swellSpine } from "../wave-shape.utils";
import { measureTrack, type TrackEnds, type WaveTrack } from "../wave-track.utils";
import { waveSpan } from "../wave.utils";

/**
 * Layer → Tailwind classes. `currentColor` is the line's own colour (the
 * streak's group sets it); the `--wave-*` values are theme tokens from
 * `globals.css`, tuned separately for the light and the dark canvas.
 */
const LAYER_CLASS: Record<WaveLayerId, string> = {
  halo: "fill-current [fill-opacity:var(--wave-halo-strength)]",
  body: "fill-current",
  core: "fill-[color-mix(in_oklab,currentColor_var(--wave-core-tint),hsl(var(--wave-core)))]",
};

/** Seconds, as the fixed-precision string the `data-wave-*` attributes carry. */
const seconds = (value: number): string => value.toFixed(3);

export interface UseWaveStreakOptions extends WaveTiming {
  /** SVG path data of the line the wave travels. */
  path: string;
  /** Stroke width of that line in px. */
  baseWidth: number;
  /** `true` when the line is a closed lap the wave never leaves. */
  closed: boolean;
  /**
   * The line's visible ends, when its path runs on past them. Compared by
   * identity: pass the same object while the ends have not moved, or the
   * line is measured again on every render.
   */
  ends?: TrackEnds;
}

export interface WaveStreakLayer {
  id: WaveLayerId;
  className: string;
  /** `filter` reference for the layer, when it is blurred. */
  filter: string | undefined;
}

export interface UseWaveStreakReturn {
  /** Attach to the group holding the track and the layer paths. */
  groupRef: React.RefObject<SVGGElement | null>;
  filterId: string;
  /** Blur radius of the glow in px, already scaled to the wave size. */
  haloBlur: number;
  layers: ReadonlyArray<WaveStreakLayer>;
  /** The timing as fixed-precision strings, for the `data-wave-*` attributes. */
  timing: Record<keyof WaveTiming, string>;
}

/** A measured line, remembered together with what it was measured from. */
interface MeasuredTrack {
  path: string;
  ends: TrackEnds | undefined;
  track: WaveTrack | null;
}

/**
 * Draws one wave streak: on every frame of the shared wave clock it works
 * out where the swell is on this line and rewrites the outline of each
 * layer to match.
 *
 * The outlines are written straight to the DOM rather than through React
 * state — sixty re-renders a second per ring and edge is exactly the cost
 * this component exists to avoid. React owns the elements; this hook owns
 * only their `d`.
 */
export function useWaveStreak({
  path,
  baseWidth,
  closed,
  ends,
  start,
  duration,
  cycle,
}: UseWaveStreakOptions): UseWaveStreakReturn {
  const groupRef = useRef<SVGGElement>(null);
  const measured = useRef<MeasuredTrack | null>(null);
  const filterId = `flow-wave-glow-${useId().replace(/\W/g, "")}`;
  // The preference is public input — hold it to the supported range here too.
  const waveSize = clampWaveSize(useFlowRenderPrefs().waveSize ?? WAVE_SIZE.default);

  useEffect(() => {
    const group = groupRef.current;
    const trackPath = group?.querySelector<SVGPathElement>("[data-wave-track]");
    if (!group || !trackPath) return;
    // Walking a path is the expensive part, and it depends only on the
    // line itself — so a change of timing or size re-uses the last walk.
    if (measured.current?.path !== path || measured.current.ends !== ends) {
      measured.current = { path, ends, track: measureTrack(trackPath, ends) };
    }
    const { track } = measured.current;
    if (!track) return;
    // For QA and E2E: how many px of the line the wave is really drawn on.
    group.setAttribute("data-wave-length", track.length.toFixed(1));

    const fullLength = WAVE_LENGTH_SECONDS * waveSize;
    const length = closed ? Math.min(fullLength, duration * WAVE_MAX_LAP_SHARE) : fullLength;
    // The layer paths are rendered from `WAVE_LAYERS`, in its order.
    const layers = Array.from(
      group.querySelectorAll<SVGPathElement>("[data-wave-layer]"),
      (element, index) => ({ element, layer: WAVE_LAYERS[index] }),
    );
    // Skips the DOM write while the swell is away and the outlines are
    // already blank — most of a crossing streak's cycle.
    let drawn = false;

    const draw = (now: number): void => {
      const span = waveSpan({ start, duration, cycle }, now, length);
      if (!span && !drawn) return;
      const spine = span ? swellSpine(track, span, closed) : [];
      layers.forEach(({ layer, element }) =>
        element.setAttribute(
          "d",
          swellOutline(spine, (swell) => layerWidth(layer, baseWidth, swell, waveSize)),
        ),
      );
      drawn = span !== null;
    };

    const unsubscribe = onWaveFrame(draw);
    return () => {
      unsubscribe();
      group.removeAttribute("data-wave-length");
      layers.forEach(({ element }) => element.removeAttribute("d"));
    };
  }, [path, ends, closed, start, duration, cycle, baseWidth, waveSize]);

  return {
    groupRef,
    filterId,
    haloBlur: WAVE_HALO_BLUR * waveSize,
    layers: WAVE_LAYERS.map((layer) => ({
      id: layer.id,
      className: LAYER_CLASS[layer.id],
      filter: layer.id === "halo" ? `url(#${filterId})` : undefined,
    })),
    timing: { start: seconds(start), duration: seconds(duration), cycle: seconds(cycle) },
  };
}
