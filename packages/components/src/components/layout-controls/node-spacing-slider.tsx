import { MIN_NODE_SPACING } from "com.db.tws.xsight.flow.core";
import { ToolbarSlider } from "./toolbar-slider";

/** Practical upper bound — laid-out elements would otherwise scroll off-canvas. */
export const MAX_NODE_SPACING = 240;
/** Step the slider snaps to. */
export const NODE_SPACING_STEP = 20;

export interface NodeSpacingSliderProps {
  /** Current node spacing in pixels. Clamped to {@link MIN_NODE_SPACING}. */
  nodeSpacing: number;
  onNodeSpacingChange: (nodeSpacing: number) => void;
  disabled?: boolean;
}

export function NodeSpacingSlider({
  nodeSpacing,
  onNodeSpacingChange,
  disabled,
}: NodeSpacingSliderProps) {
  return (
    <ToolbarSlider
      label="Node spacing"
      tooltip="Node spacing (px)"
      value={nodeSpacing}
      min={MIN_NODE_SPACING}
      max={MAX_NODE_SPACING}
      step={NODE_SPACING_STEP}
      readout={String(nodeSpacing)}
      valueText={`${nodeSpacing} pixels`}
      onValueChange={onNodeSpacingChange}
      disabled={disabled}
      trackClassName="w-[80px]"
      readoutClassName="w-6"
    />
  );
}
