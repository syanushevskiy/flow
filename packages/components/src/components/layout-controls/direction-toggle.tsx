import { ArrowRight, ArrowDown } from "lucide-react";
import type { LayoutDirection } from "com.db.tws.xsight.flow.core";
import { SegmentedChoice, type SegmentedOption } from "./segmented-choice";

const DIRECTIONS: ReadonlyArray<SegmentedOption<LayoutDirection>> = [
  { value: "horizontal", label: "Horizontal", name: "Horizontal layout", Icon: ArrowRight },
  { value: "vertical", label: "Vertical", name: "Vertical layout", Icon: ArrowDown },
];

export interface DirectionToggleProps {
  direction: LayoutDirection;
  onDirectionChange: (direction: LayoutDirection) => void;
  disabled?: boolean;
}

/**
 * Which way the flow is laid out: `→ Horizontal` / `↓ Vertical`. The
 * buttons are named `"Horizontal layout"` / `"Vertical layout"` — what
 * screen readers announce and e2e steps press — and carry `aria-pressed`.
 */
export function DirectionToggle({ direction, onDirectionChange, disabled }: DirectionToggleProps) {
  return (
    <SegmentedChoice
      label="Layout direction"
      options={DIRECTIONS}
      value={direction}
      onChange={onDirectionChange}
      disabled={disabled}
    />
  );
}
