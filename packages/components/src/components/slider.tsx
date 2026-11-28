// Vendored from https://ui.shadcn.com/r/styles/new-york/slider.json
// Modifications: vertical-orientation styling for ZoomSlider (track/range);
// accessible name and value text forwarded to the thumb.
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "../lib/cn";

const Slider = forwardRef<
  ElementRef<typeof SliderPrimitive.Root>,
  ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(
  (
    {
      className,
      orientation = "horizontal",
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-valuetext": ariaValueText,
      ...props
    },
    ref,
  ) => (
    <SliderPrimitive.Root
      ref={ref}
      orientation={orientation}
      className={cn(
        "relative flex touch-none select-none items-center",
        orientation === "horizontal" ? "w-full" : "h-full flex-col",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        className={cn(
          "relative grow overflow-hidden rounded-full bg-primary/20",
          orientation === "horizontal" ? "h-1.5 w-full" : "w-1.5 h-full",
        )}
      >
        <SliderPrimitive.Range
          className={cn("absolute bg-primary", orientation === "horizontal" ? "h-full" : "w-full")}
        />
      </SliderPrimitive.Track>
      {/* The thumb is the element with `role="slider"` — the one assistive
          tech focuses and announces — so the name and the value text
          belong on it, not on the root that merely lays the slider out. */}
      <SliderPrimitive.Thumb
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-valuetext={ariaValueText}
        className="block h-4 w-4 rounded-full border border-primary/50 bg-background shadow transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
      />
    </SliderPrimitive.Root>
  ),
);
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
