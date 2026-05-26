import { Spline, CornerDownRight, MoveRight } from "lucide-react";
import type { EdgeRouting } from "com.db.tws.xsight.flow.api";
import { Button } from "../button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";

const EDGE_ROUTINGS: ReadonlyArray<{
  value: EdgeRouting;
  label: string;
  Icon: typeof Spline;
}> = [
  { value: "ORTHOGONAL", label: "Orthogonal", Icon: CornerDownRight },
  { value: "POLYLINE", label: "Polyline", Icon: MoveRight },
  { value: "SPLINES", label: "Splines", Icon: Spline },
];

const ICON_BY_VALUE = new Map(EDGE_ROUTINGS.map((r) => [r.value, r.Icon]));
const LABEL_BY_VALUE = new Map(EDGE_ROUTINGS.map((r) => [r.value, r.label]));

export interface EdgeRoutingPickerProps {
  edgeRouting: EdgeRouting;
  onEdgeRoutingChange: (edgeRouting: EdgeRouting) => void;
  disabled?: boolean;
}

/**
 * Icon-only button that cycles `ORTHOGONAL → POLYLINE → SPLINES →
 * ORTHOGONAL` on click. Replaces the previous `<select>` purely to
 * narrow the LayoutControls panel so its left edge doesn't end up
 * over canvas nodes in small viewports. The aria-label and tooltip
 * carry the current selection so the control remains discoverable.
 */
export function EdgeRoutingPicker({
  edgeRouting,
  onEdgeRoutingChange,
  disabled,
}: EdgeRoutingPickerProps) {
  const Icon = ICON_BY_VALUE.get(edgeRouting) ?? Spline;
  const label = LABEL_BY_VALUE.get(edgeRouting) ?? edgeRouting;
  const onClick = () => {
    const order = EDGE_ROUTINGS.map((r) => r.value);
    const i = order.indexOf(edgeRouting);
    onEdgeRoutingChange(order[(i + 1) % order.length]);
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          aria-label="Edge routing"
          aria-valuetext={label}
          onClick={onClick}
          className="h-8 w-8"
        >
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Edge routing: {label} (click to cycle)</TooltipContent>
    </Tooltip>
  );
}
