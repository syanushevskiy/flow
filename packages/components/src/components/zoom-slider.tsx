// Vendored from https://ui.reactflow.dev/registry/zoom-slider.json
// Modifications:
//  - relative imports (./button, ./slider, ../lib/cn) instead of @/ aliases
//  - fit-view button gained visible "Fit view" label next to its icon (a11y +
//    discoverability after the editor toolbar's zoom/fit buttons were removed)
//  - the slider and its icon-only zoom in / out buttons carry accessible
//    names; the slider announces its value as a percentage
import { Maximize, Minus, Plus } from "lucide-react";
import { Panel, useViewport, useStore, useReactFlow, type PanelProps } from "@xyflow/react";
import { Button } from "./button";
import { Slider } from "./slider";
import { cn } from "../lib/cn";

export function ZoomSlider({
  className,
  orientation = "horizontal",
  ...props
}: Omit<PanelProps, "children"> & {
  orientation?: "horizontal" | "vertical";
}) {
  const { zoom } = useViewport();
  const { zoomTo, zoomIn, zoomOut, fitView } = useReactFlow();
  const minZoom = useStore((state) => state.minZoom);
  const maxZoom = useStore((state) => state.maxZoom);

  return (
    <Panel
      className={cn(
        "bg-primary-foreground text-foreground flex gap-1 rounded-md p-1",
        orientation === "horizontal" ? "flex-row" : "flex-col",
        className,
      )}
      {...props}
    >
      <div
        className={cn("flex gap-1", orientation === "horizontal" ? "flex-row" : "flex-col-reverse")}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="Zoom out"
          onClick={() => zoomOut({ duration: 300 })}
        >
          <Minus className="h-4 w-4" />
        </Button>
        <Slider
          className={cn(orientation === "horizontal" ? "w-[140px]" : "h-[140px]")}
          orientation={orientation}
          aria-label="Zoom"
          aria-valuetext={`${(100 * zoom).toFixed(0)}%`}
          value={[zoom]}
          min={minZoom}
          max={maxZoom}
          step={0.1}
          onValueChange={(values) => zoomTo(values[0])}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Zoom in"
          onClick={() => zoomIn({ duration: 300 })}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <Button
        className={cn(
          "tabular-nums",
          orientation === "horizontal" ? "w-[140px] min-w-10" : "h-[40px] w-[40px]",
        )}
        variant="ghost"
        onClick={() => zoomTo(1, { duration: 300 })}
      >
        {(100 * zoom).toFixed(0)}%
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => fitView({ duration: 300 })}
        aria-label="Fit view"
        className="gap-1.5"
      >
        <Maximize className="h-4 w-4" />
        <span>Fit view</span>
      </Button>
    </Panel>
  );
}
