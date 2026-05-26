import type { RingType } from "com.db.tws.xsight.flow.api";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";

/**
 * Global-only — every ring-bearing node uses the selected style.
 * Defaults to `"outer"` when the store has `null` (no `FlowConfig.ringType`
 * supplied at load).
 */
const RING_TYPES_OPTIONS: ReadonlyArray<{ value: RingType; label: string }> = [
  { value: "outer", label: "Outer" },
  { value: "inset", label: "Inset" },
];

// Narrow fixed-width select — keeps the LayoutControls panel from
// overlapping canvas nodes. Stays a `<select>` (not an icon-cycle
// button) because e2e tests target it via `picker.selectOption(...)`.
const SELECT_CLASS =
  "bg-background text-foreground h-8 w-[64px] rounded-md border px-1 text-[10px] focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed";

export interface RingTypePickerProps {
  ringType?: RingType | null;
  onRingTypeChange: (ringType: RingType) => void;
  disabled?: boolean;
}

export function RingTypePicker({ ringType, onRingTypeChange, disabled }: RingTypePickerProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <select
          aria-label="Ring type"
          value={ringType ?? "outer"}
          disabled={disabled}
          onChange={(e) => onRingTypeChange(e.target.value as RingType)}
          className={SELECT_CLASS}
        >
          {RING_TYPES_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </TooltipTrigger>
      <TooltipContent>Status ring type</TooltipContent>
    </Tooltip>
  );
}
