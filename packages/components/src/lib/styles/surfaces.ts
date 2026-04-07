import { cva } from "class-variance-authority";

export const surfaceVariants = cva("rounded-lg border bg-card text-card-foreground", {
  variants: {
    elevation: {
      flat: "shadow-none",
      low: "shadow-sm",
      medium: "shadow-md",
      high: "shadow-lg",
    },
    padding: {
      none: "p-0",
      sm: "p-3",
      md: "p-4",
      lg: "p-6",
    },
  },
  defaultVariants: {
    elevation: "low",
    padding: "md",
  },
});

export const statusVariants = cva("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", {
  variants: {
    variant: {
      success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      warning: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      info: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    },
  },
  defaultVariants: {
    variant: "info",
  },
});
