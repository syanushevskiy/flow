import type { EdgeRouting } from "com.db.tws.xsight.flow.api";
import { SegmentedChoice, type SegmentedOption } from "./segmented-choice";

const EDGE_ROUTINGS: ReadonlyArray<SegmentedOption<EdgeRouting>> = [
  { value: "ORTHOGONAL", label: "Orthogonal" },
  { value: "POLYLINE", label: "Polyline" },
  { value: "SPLINES", label: "Splines" },
];

export interface EdgeRoutingPickerProps {
  edgeRouting: EdgeRouting;
  onEdgeRoutingChange: (edgeRouting: EdgeRouting) => void;
  disabled?: boolean;
}

/**
 * How ELK draws the edges — all three strategies side by side
 * (`Orthogonal` · `Polyline` · `Splines`) in a group named
 * `"Edge routing"`, the current one pressed.
 */
export function EdgeRoutingPicker({
  edgeRouting,
  onEdgeRoutingChange,
  disabled,
}: EdgeRoutingPickerProps) {
  return (
    <SegmentedChoice
      label="Edge routing"
      options={EDGE_ROUTINGS}
      value={edgeRouting}
      onChange={onEdgeRoutingChange}
      disabled={disabled}
    />
  );
}
