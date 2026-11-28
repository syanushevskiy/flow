import { Panel, type PanelProps } from "@xyflow/react";
import type { EdgeRouting, RingType } from "com.db.tws.xsight.flow.api";
import { WAVE_SIZE, type LayoutDirection } from "com.db.tws.xsight.flow.core";
import { TooltipProvider } from "./tooltip";
import { DirectionToggle } from "./layout-controls/direction-toggle";
import { NodeSpacingSlider } from "./layout-controls/node-spacing-slider";
import { EdgeRoutingPicker } from "./layout-controls/edge-routing-picker";
import { RingTypePicker } from "./layout-controls/ring-type-picker";
import { DarkModeToggle } from "./layout-controls/dark-mode-toggle";
import { CometAnimationToggle } from "./layout-controls/comet-animation-toggle";
import { WaveSizeSlider } from "./layout-controls/wave-size-slider";
import { useAnimationHold } from "./layout-controls/hooks/use-animation-hold";
import { cn } from "../lib/cn";

// Re-export so existing imports of `MAX_NODE_SPACING` / `NODE_SPACING_STEP`
// from this module keep working after the split.
export { MAX_NODE_SPACING, NODE_SPACING_STEP } from "./layout-controls/node-spacing-slider";

export interface LayoutControlsProps extends Omit<PanelProps, "children"> {
  direction: LayoutDirection;
  onDirectionChange: (direction: LayoutDirection) => void;
  /** Current node spacing in pixels. */
  nodeSpacing: number;
  onNodeSpacingChange: (nodeSpacing: number) => void;
  /** Current ELK edge-routing strategy. Optional — when omitted the picker is hidden. */
  edgeRouting?: EdgeRouting;
  onEdgeRoutingChange?: (edgeRouting: EdgeRouting) => void;
  /**
   * Current global ring-type override. `null`/`undefined` is treated as
   * the default (`"outer"`); the picker always shows a concrete choice.
   * Optional — when `onRingTypeChange` is omitted the picker is hidden.
   */
  ringType?: RingType | null;
  onRingTypeChange?: (ringType: RingType) => void;
  /**
   * Current dark-mode flag. Optional — when `onDarkModeChange` is
   * omitted the toggle is hidden.
   */
  darkMode?: boolean;
  onDarkModeChange?: (darkMode: boolean) => void;
  /**
   * Current state of the wave-animation toggle (the setting keeps its
   * original name, `cometAnimation`). Optional — when
   * `onCometAnimationChange` is omitted the toggle is hidden.
   */
  cometAnimation?: boolean;
  onCometAnimationChange?: (cometAnimation: boolean) => void;
  /**
   * `true` while the animation is on but held back because too many
   * nodes are running (`ProgressWave.saturated`). The toggle then looks
   * paused and its tooltip says why; the wave-size slider is disabled.
   * (The same happens, on its own, when the user's system asks for
   * reduced motion.)
   */
  animationPaused?: boolean;
  /**
   * Current progress-wave size, as a multiple of its designed size.
   * Optional — when `onWaveSizeChange` is omitted the slider is hidden.
   */
  waveSize?: number;
  onWaveSizeChange?: (waveSize: number) => void;
  disabled?: boolean;
}

export function LayoutControls({
  className,
  direction,
  onDirectionChange,
  nodeSpacing,
  onNodeSpacingChange,
  edgeRouting,
  onEdgeRoutingChange,
  ringType,
  onRingTypeChange,
  darkMode,
  onDarkModeChange,
  cometAnimation,
  onCometAnimationChange,
  animationPaused,
  waveSize,
  onWaveSizeChange,
  disabled,
  ...props
}: LayoutControlsProps) {
  const heldBy = useAnimationHold(animationPaused);

  return (
    <Panel
      className={cn(
        "bg-primary-foreground text-foreground flex items-center gap-2 rounded-md border p-1 shadow-sm",
        className,
      )}
      {...props}
    >
      <TooltipProvider>
        <DirectionToggle
          direction={direction}
          onDirectionChange={onDirectionChange}
          disabled={disabled}
        />
        <NodeSpacingSlider
          nodeSpacing={nodeSpacing}
          onNodeSpacingChange={onNodeSpacingChange}
          disabled={disabled}
        />
        {edgeRouting !== undefined && onEdgeRoutingChange && (
          <EdgeRoutingPicker
            edgeRouting={edgeRouting}
            onEdgeRoutingChange={onEdgeRoutingChange}
            disabled={disabled}
          />
        )}
        {onRingTypeChange && (
          <RingTypePicker
            ringType={ringType}
            onRingTypeChange={onRingTypeChange}
            disabled={disabled}
          />
        )}
        {onDarkModeChange && (
          <DarkModeToggle
            darkMode={darkMode}
            onDarkModeChange={onDarkModeChange}
            disabled={disabled}
          />
        )}
        {onCometAnimationChange && (
          <CometAnimationToggle
            cometAnimation={cometAnimation ?? true}
            onCometAnimationChange={onCometAnimationChange}
            heldBy={heldBy}
            disabled={disabled}
          />
        )}
        {onWaveSizeChange && (
          <WaveSizeSlider
            waveSize={waveSize ?? WAVE_SIZE.default}
            onWaveSizeChange={onWaveSizeChange}
            // Switched off or held still, there is no wave to size.
            disabled={disabled || cometAnimation === false || heldBy !== undefined}
          />
        )}
      </TooltipProvider>
    </Panel>
  );
}
