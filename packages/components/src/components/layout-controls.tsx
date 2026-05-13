import { ArrowRight, ArrowDown } from "lucide-react";
import { Panel, type PanelProps } from "@xyflow/react";
import { MIN_NODE_SPACING, type LayoutDirection } from "com.db.tws.xsight.flow.core";
import { Button } from "./button";
import { Slider } from "./slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { cn } from "../lib/cn";

const DIRECTIONS: ReadonlyArray<{
  value: LayoutDirection;
  label: string;
  Icon: typeof ArrowRight;
}> = [
  { value: "horizontal", label: "Horizontal", Icon: ArrowRight },
  { value: "vertical", label: "Vertical", Icon: ArrowDown },
];

/** Practical upper bound for the spacing slider — laid out elements would otherwise scroll off-canvas. */
export const MAX_NODE_SPACING = 240;
/** Step the slider snaps to. */
export const NODE_SPACING_STEP = 20;

export interface LayoutControlsProps extends Omit<PanelProps, "children"> {
  direction: LayoutDirection;
  onDirectionChange: (direction: LayoutDirection) => void;
  /** Current node spacing in pixels. Clamped to {@link MIN_NODE_SPACING}. */
  nodeSpacing: number;
  onNodeSpacingChange: (nodeSpacing: number) => void;
  disabled?: boolean;
}

export function LayoutControls({
  className,
  direction,
  onDirectionChange,
  nodeSpacing,
  onNodeSpacingChange,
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
        <div className="flex gap-1">
          {DIRECTIONS.map(({ value, label, Icon }) => {
            const active = direction === value;
            return (
              <Button
                key={value}
                variant={active ? "default" : "ghost"}
                size="sm"
                disabled={disabled}
                aria-label={`${label} layout`}
                aria-pressed={active}
                onClick={() => onDirectionChange(value)}
                className="gap-1.5"
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Button>
            );
          })}
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2 px-2">
              <Slider
                className="w-[120px]"
                aria-label="Node spacing"
                min={MIN_NODE_SPACING}
                max={MAX_NODE_SPACING}
                step={NODE_SPACING_STEP}
                value={[nodeSpacing]}
                disabled={disabled}
                onValueChange={(values) => onNodeSpacingChange(values[0])}
              />
              <span className="text-xs tabular-nums text-muted-foreground w-8 text-right">
                {nodeSpacing}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Node spacing (px)</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </Panel>
  );
}
