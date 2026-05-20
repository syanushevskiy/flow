import type { EdgeRouting } from "com.db.tws.xsight.flow.api";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";

const EDGE_ROUTINGS: ReadonlyArray<{ value: EdgeRouting; label: string }> = [
  { value: "ORTHOGONAL", label: "Orthogonal" },
  { value: "POLYLINE", label: "Polyline" },
  { value: "SPLINES", label: "Splines" },
];

const SELECT_CLASS =
  "bg-background text-foreground h-8 rounded-md border px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed";

export interface EdgeRoutingPickerProps {
  edgeRouting: EdgeRouting;
  onEdgeRoutingChange: (edgeRouting: EdgeRouting) => void;
  disabled?: boolean;
}

export function EdgeRoutingPicker({
  edgeRouting,
  onEdgeRoutingChange,
  disabled,
}: EdgeRoutingPickerProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <select
          aria-label="Edge routing"
          value={edgeRouting}
          disabled={disabled}
          onChange={(e) => onEdgeRoutingChange(e.target.value as EdgeRouting)}
          className={SELECT_CLASS}
        >
          {EDGE_ROUTINGS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </TooltipTrigger>
      <TooltipContent>Edge routing</TooltipContent>
    </Tooltip>
  );
}
