import { cva } from "class-variance-authority";

/**
 * Variants for the edge condition builder, which reads as ONE line of
 * condition that wraps where it must:
 *
 *   when [status is approved] AND [role is admin] AND ( [tier is gold] OR [vip is true] )
 *
 * Colour tells the structure apart at a glance: the AND pill is blue, OR
 * amber, a nested group's parentheses and tint violet; a rule is a white
 * chip that turns red while it needs attention. All colours are theme
 * tokens (`--condition-and/-or/-group` in `globals.css`).
 */

/**
 * A text input / select inside a rule chip. It sizes to what it holds
 * (`field-sizing: content`, with the `size` attribute as the fallback) so
 * a rule is as wide as its words, not as wide as the form.
 */
export const conditionControlVariants = cva(
  "h-7 min-w-[3ch] max-w-[12rem] shrink border border-transparent bg-transparent px-1.5 text-sm text-foreground [field-sizing:content] placeholder:text-muted-foreground/70 hover:border-input focus-visible:relative focus-visible:z-10 focus-visible:border-input focus-visible:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:border-transparent aria-[invalid=true]:border-destructive aria-[invalid=true]:bg-destructive/5",
  {
    variants: {
      part: {
        /** The field: what the rule tests — the subject of the sentence. */
        field: "rounded-md font-semibold",
        /** The operator words: quiet, so the field and value stand out. */
        operator: "cursor-pointer rounded-md pr-0.5 text-muted-foreground disabled:cursor-default",
        /** The value, after its type toggle. */
        value: "rounded-l-none rounded-r-md font-mono text-[0.8125rem]",
      },
    },
  },
);

/** The value-type toggle in front of the value: `abc` / `123` / `T/F`. */
export const valueKindToggleVariants = cva(
  "inline-flex h-7 shrink-0 items-center rounded-l-md bg-muted px-1 font-mono text-[9px] font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:text-muted-foreground",
);

/** One rule: a chip holding field · operator · value — and, below, what it still needs. */
export const ruleChipVariants = cva(
  "inline-flex max-w-full flex-col rounded-md border bg-background p-0.5 shadow-xs transition-colors",
  {
    variants: {
      invalid: {
        true: "border-destructive/60",
        false: "border-border",
      },
    },
    defaultVariants: { invalid: false },
  },
);

/** A group nested in another: its parts between big parentheses, on a faint violet tint. */
export const nestedGroupVariants = cva(
  "inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-lg px-1 py-0.5 ring-1 ring-inset transition-colors",
  {
    variants: {
      invalid: {
        true: "bg-destructive/5 ring-destructive/50",
        false: "bg-condition-group/5 ring-condition-group/20",
      },
    },
    defaultVariants: { invalid: false },
  },
);

/** "(" and ")" around a nested group — large, so where it opens and closes is plain. */
export const parenVariants = cva(
  "select-none text-2xl font-light leading-none text-condition-group",
);

/** The AND / OR pill between two parts — press it to switch the group's joiner. */
export const joinerVariants = cva(
  "inline-flex h-6 shrink-0 items-center rounded-full px-2 text-[11px] font-bold uppercase tracking-wider ring-1 ring-inset transition-colors",
  {
    variants: {
      join: {
        and: "bg-condition-and/10 text-condition-and ring-condition-and/30",
        or: "bg-condition-or/10 text-condition-or ring-condition-or/30",
      },
      interactive: {
        true: "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        false: "",
      },
    },
    compoundVariants: [
      { join: "and", interactive: true, className: "hover:bg-condition-and/20" },
      { join: "or", interactive: true, className: "hover:bg-condition-or/20" },
    ],
    defaultVariants: { interactive: false },
  },
);

/** The small dashed "+ rule" / "+ ( group )" buttons at the end of a group. */
export const addPartVariants = cva(
  "inline-flex h-6 shrink-0 items-center gap-0.5 rounded-full border border-dashed px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  {
    variants: {
      part: {
        rule: "border-input text-muted-foreground hover:border-foreground/40 hover:bg-accent hover:text-foreground",
        group:
          "border-condition-group/40 text-condition-group hover:border-condition-group/70 hover:bg-condition-group/10",
      },
    },
  },
);

/** The preview under the builder: the condition read as a sentence, plus its CEL. */
export const conditionPreviewVariants = cva("flex flex-col gap-1.5 rounded-md p-2.5", {
  variants: {
    status: {
      complete: "bg-muted/60",
      incomplete: "bg-muted/40 text-muted-foreground",
      refused: "bg-destructive/10 text-destructive",
    },
  },
});

/** One piece of the preview sentence. */
export const conditionTokenVariants = cva("", {
  variants: {
    style: {
      field: "font-semibold text-foreground",
      operator: "text-muted-foreground",
      value:
        "rounded bg-background px-1 font-mono text-[0.8125rem] text-foreground ring-1 ring-inset ring-border",
      and: "text-[11px] font-bold uppercase tracking-wide text-condition-and",
      or: "text-[11px] font-bold uppercase tracking-wide text-condition-or",
      paren: "font-bold text-condition-group",
    },
  },
});
