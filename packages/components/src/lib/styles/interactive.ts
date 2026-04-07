import { cva } from "class-variance-authority";

export const focusRingVariants = cva(
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      offset: {
        none: "focus-visible:ring-offset-0",
        sm: "focus-visible:ring-offset-1",
        md: "focus-visible:ring-offset-2",
      },
    },
    defaultVariants: {
      offset: "md",
    },
  },
);

export const disabledVariants = cva("", {
  variants: {
    disabled: {
      true: "pointer-events-none opacity-50",
    },
  },
  defaultVariants: {
    disabled: false,
  },
});
