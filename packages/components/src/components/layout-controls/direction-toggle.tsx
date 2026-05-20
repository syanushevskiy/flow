import { ArrowRight, ArrowDown } from "lucide-react";
import type { LayoutDirection } from "com.db.tws.xsight.flow.core";
import { Button } from "../button";

const DIRECTIONS: ReadonlyArray<{
  value: LayoutDirection;
  label: string;
  Icon: typeof ArrowRight;
}> = [
  { value: "horizontal", label: "Horizontal", Icon: ArrowRight },
  { value: "vertical", label: "Vertical", Icon: ArrowDown },
];

export interface DirectionToggleProps {
  direction: LayoutDirection;
  onDirectionChange: (direction: LayoutDirection) => void;
  disabled?: boolean;
}

export function DirectionToggle({ direction, onDirectionChange, disabled }: DirectionToggleProps) {
  return (
    <div className="flex gap-1">
      {DIRECTIONS.map(({ value, label, Icon }) => (
        <Button
          key={value}
          variant={direction === value ? "default" : "ghost"}
          size="sm"
          disabled={disabled}
          aria-label={`${label} layout`}
          aria-pressed={direction === value}
          onClick={() => onDirectionChange(value)}
          className="gap-1.5"
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
        </Button>
      ))}
    </div>
  );
}
