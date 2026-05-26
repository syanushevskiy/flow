import { Panel, type PanelProps } from "@xyflow/react";
import type { EdgeRouting, RingType } from "com.db.tws.xsight.flow.api";
import type { LayoutDirection } from "com.db.tws.xsight.flow.core";
import { TooltipProvider } from "./tooltip";
import { DirectionToggle } from "./layout-controls/direction-toggle";
import { NodeSpacingSlider } from "./layout-controls/node-spacing-slider";
import { EdgeRoutingPicker } from "./layout-controls/edge-routing-picker";
import { RingTypePicker } from "./layout-controls/ring-type-picker";
import { DarkModeToggle } from "./layout-controls/dark-mode-toggle";
import { CometAnimationToggle } from "./layout-controls/comet-animation-toggle";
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
   * Current state of the comet-animation toggle. Optional — when
   * `onCometAnimationChange` is omitted the toggle is hidden.
   */
  cometAnimation?: boolean;
  onCometAnimationChange?: (cometAnimation: boolean) => void;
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
  disabled,
  ...props
}: LayoutControlsProps) {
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
            disabled={disabled}
          />
        )}
      </TooltipProvider>
    </Panel>
  );
}
