import { cva } from "class-variance-authority";

export const headingVariants = cva("font-semibold tracking-tight text-foreground", {
  variants: {
    level: {
      h1: "text-3xl lg:text-4xl",
      h2: "text-2xl lg:text-3xl",
      h3: "text-xl lg:text-2xl",
      h4: "text-lg",
    },
  },
  defaultVariants: {
    level: "h2",
  },
});

export const textVariants = cva("text-foreground", {
  variants: {
    size: {
      sm: "text-sm",
      base: "text-base",
      lg: "text-lg",
    },
    muted: {
      true: "text-muted-foreground",
    },
  },
  defaultVariants: {
    size: "base",
  },
});
