import type { RingType } from "com.db.tws.xsight.flow.api";
import { SegmentedChoice, type SegmentedOption } from "./segmented-choice";

/**
 * Global-only — every ring-bearing node uses the selected style.
 * Shows `"outer"` when the store has `null` (no `FlowConfig.ringType`
 * supplied at load).
 */
const RING_TYPES: ReadonlyArray<SegmentedOption<RingType>> = [
  { value: "outer", label: "Outer" },
  { value: "inset", label: "Inset" },
];

export interface RingTypePickerProps {
  ringType?: RingType | null;
  onRingTypeChange: (ringType: RingType) => void;
  disabled?: boolean;
}

/** Where status rings are drawn — `Outer` / `Inset`, in a group named `"Ring type"`. */
export function RingTypePicker({ ringType, onRingTypeChange, disabled }: RingTypePickerProps) {
  return (
    <SegmentedChoice
      label="Ring type"
      options={RING_TYPES}
      value={ringType ?? "outer"}
      onChange={onRingTypeChange}
      disabled={disabled}
    />
  );
}
