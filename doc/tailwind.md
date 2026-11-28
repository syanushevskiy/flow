# Tailwind CSS Guide

This project uses **Tailwind CSS v4** with a CSS-first configuration. There is
no JavaScript config driving production builds — everything lives in a single
stylesheet and TypeScript variant helpers.

---

## Quick orientation

| What                                        | Where                                     |
| ------------------------------------------- | ----------------------------------------- |
| Master stylesheet (tokens, layers, sources) | `packages/components/src/globals.css`     |
| Class-merge utility (`cn`)                  | `packages/components/src/lib/cn.ts`       |
| CVA variant helpers                         | `packages/components/src/lib/styles/*.ts` |
| App CSS entry                               | `apps/main/src/index.css`                 |
| Tailwind Vite plugin                        | `apps/main/vite.config.ts`                |
| PostCSS fallback (Storybook / tsup)         | `postcss.config.js` (root)                |

---

## How Tailwind is wired up

### Production app (`apps/main`)

The Vite config loads the official `@tailwindcss/vite` plugin. The app's CSS
entry is a single import:

```css
/* apps/main/src/index.css */
@import "com.db.tws.xsight.flow.components/globals.css";
```

The import resolves through a Vite alias to
`packages/components/src/globals.css`. That file contains everything Tailwind
needs — no JS config required.

### Component library (`packages/components`)

The library does **not** compile its own CSS. `tsup` builds only TypeScript.
`globals.css` is exported raw via `package.json`:

```jsonc
"exports": {
  ".":              { "import": "./dist/index.js", "types": "./dist/index.d.ts" },
  "./globals.css":  "./src/globals.css"
}
```

The consuming app (or Storybook) is responsible for processing it through
Tailwind.

### Source scanning

Tailwind v4 uses `@source` directives instead of a `content` array:

```css
@source "./components";
@source "./lib";
@source "../../editor/src";
```

This tells Tailwind which directories to scan for class names. The `editor`
package is included so its TSX files are covered without a separate build.

---

## The master stylesheet: `globals.css`

This single file does four things:

1. **Loads Tailwind** — `@import "tailwindcss"`
2. **Declares sources** — `@source` directives for class scanning
3. **Registers design tokens** — `@theme { ... }` block
4. **Defines base variables** — `@layer base` with `:root` and `.dark`

### Token architecture (two layers)

**Layer 1 — raw HSL values** set on `:root` and `.dark`:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 240 10% 3.9%;
  --primary: 240 5.9% 10%;
  /* ... */
}

.dark {
  --background: 240 10% 3.9%;
  --foreground: 0 0% 98%;
  /* ... */
}
```

Values are bare HSL triplets (no `hsl()` wrapper) so they can be composed with
alpha modifiers.

**Layer 2 — `@theme` tokens** wrap layer 1 values and register them as Tailwind
utilities:

```css
@theme {
  --color-background: hsl(var(--background));
  --color-primary: hsl(var(--primary));
  --color-muted-foreground: hsl(var(--muted-foreground));
  /* ... */
}
```

Once `--color-primary` is declared in `@theme`, Tailwind automatically generates
utilities like `bg-primary`, `text-primary`, `border-primary`, `ring-primary`,
and their alpha variants (`bg-primary/50`).

### Standard tokens (shadcn/ui palette)

These follow the shadcn/ui naming convention:

| Token                                    | Purpose                          |
| ---------------------------------------- | -------------------------------- |
| `background` / `foreground`              | Page background and default text |
| `card` / `card-foreground`               | Card surfaces                    |
| `popover` / `popover-foreground`         | Popovers, dropdowns              |
| `primary` / `primary-foreground`         | Primary actions (buttons, links) |
| `secondary` / `secondary-foreground`     | Secondary actions                |
| `muted` / `muted-foreground`             | Subdued backgrounds and text     |
| `accent` / `accent-foreground`           | Hover/focus accents              |
| `destructive` / `destructive-foreground` | Dangerous actions                |
| `border`                                 | Default border color             |
| `input`                                  | Form input borders               |
| `ring`                                   | Focus ring color                 |

### Domain-specific tokens

The project adds flow-specific tokens for node and edge colors:

```css
--color-edge-success: hsl(var(--edge-success));
--color-edge-running: hsl(var(--edge-running));
--color-edge-failed: hsl(var(--edge-failed));
--color-node-initiation: hsl(var(--node-initiation));
--color-node-ending: hsl(var(--node-ending));
--color-node-running: hsl(var(--node-running));
--color-node-failed: hsl(var(--node-failed));
--color-node-success: hsl(var(--node-success));
```

These produce utilities like `text-node-success`, `bg-node-running/10`,
`ring-node-failed/30`.

### Progress-wave tokens

The progress wave is drawn in the colour of the line it travels, so it
needs no colour of its own — only three tokens for the parts that must
differ between a light and a dark canvas. They are defined under `:root`
and `.dark` in `globals.css`:

| Token                  | What it controls                                             | Light      | Dark  |
| ---------------------- | ------------------------------------------------------------ | ---------- | ----- |
| `--wave-core`          | Colour the streak down the middle of the swell is mixed with | near-black | white |
| `--wave-core-tint`     | Share of the line's own colour kept in that streak           | `64%`      | `8%`  |
| `--wave-halo-strength` | Opacity (0–1) of the glow around the swell                   | `0.45`     | `1`   |

On a dark canvas the core is a near-white glare; on a light canvas it is a
deeper shade of the line, because a white streak there reads as a gap.

### Border radius tokens

```css
@theme {
  --radius-lg: var(--radius);
  --radius-md: calc(var(--radius) - 2px);
  --radius-sm: calc(var(--radius) - 4px);
}
```

The base `--radius` is set to `0.5rem` in `:root`. Use `rounded-sm`,
`rounded-md`, `rounded-lg` in your classes.

---

## Adding a new design token

1. Add the raw HSL value to `:root` (and `.dark` if it differs) in
   `globals.css`:

   ```css
   :root {
     --my-color: 210 40% 50%;
   }
   .dark {
     --my-color: 210 40% 70%;
   }
   ```

2. Register it in the `@theme` block:

   ```css
   @theme {
     --color-my-color: hsl(var(--my-color));
   }
   ```

3. Use it in components:

   ```tsx
   <div className="bg-my-color text-my-color/80" />
   ```

That's it — no rebuild of a JS config, no plugin changes.

---

## `cn()` — class merging

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- `clsx` handles conditional logic — falsy values, arrays, objects.
- `twMerge` resolves Tailwind conflicts (`p-4` + `p-6` becomes `p-6`).

**Always wrap classes with `cn()` when a component accepts a `className` prop**:

```tsx
export function Card({ className, ...props }: CardProps) {
  return <div className={cn("rounded-lg border bg-card p-4", className)} {...props} />;
}
```

This lets callers override defaults without class duplication.

`cn` is exported from the components package:

```ts
import { cn } from "com.db.tws.xsight.flow.components";
```

---

## CVA — class-variance-authority

CVA defines variant-driven class maps. It is the primary way to create
multi-variant components.

### Defining variants

```ts
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  // Base classes (always applied)
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);
```

### Using in a component

```tsx
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
  ),
);
```

`VariantProps<typeof buttonVariants>` extracts the type:
`{ variant?: "default" | "destructive" | ... ; size?: "default" | "sm" | ... }`.

### Existing CVA definitions

| File                                        | Variants                                | Purpose                     |
| ------------------------------------------- | --------------------------------------- | --------------------------- |
| `lib/styles/interactive.ts`                 | `focusRingVariants`, `disabledVariants` | Focus rings, disabled state |
| `lib/styles/layout.ts`                      | `sectionVariants`, `stackVariants`      | Sections, flex stacks       |
| `lib/styles/surfaces.ts`                    | `surfaceVariants`, `statusVariants`     | Cards, status badges        |
| `lib/styles/typography.ts`                  | `headingVariants`, `textVariants`       | Headings (h1–h4), body text |
| `components/button.tsx`                     | `buttonVariants`                        | Button variants and sizes   |
| `components/label.tsx`                      | `labelVariants`                         | Form labels                 |
| `components/flow-nodes/node-primitive.tsx`  | `baseNodeVariants`                      | Flow node container         |
| `components/flow-nodes/node-status-tag.tsx` | `statusTagVariants`                     | Node status badges          |

Compose CVA functions together with `cn()`:

```tsx
<div
  className={cn(
    surfaceVariants({ elevation: "sm" }),
    stackVariants({ direction: "col", gap: "md" }),
    className,
  )}
/>
```

---

## Dark mode

Dark mode uses the **class strategy** — a `.dark` class on `<html>` swaps the
CSS variables.

### How it toggles

1. `useThemeState` hook adds/removes the `dark`/`light` class on
   `document.documentElement` and persists the preference to `localStorage`.
2. `ThemeProvider` wraps the app and exposes `{ theme, setTheme }` via context.
3. `useTheme()` reads the current theme from context.
4. In the iframe editor, `ConfigBridge` bridges the editor store's `darkMode`
   boolean to `setTheme()`.

### Writing dark-mode-aware classes

Because the raw CSS variables change between `:root` and `.dark`, most semantic
utilities (`bg-background`, `text-foreground`, `bg-card`, etc.) adapt
automatically. You rarely need explicit `dark:` prefixes.

Use `dark:` only when a value genuinely differs beyond the token swap:

```tsx
{
  /* DO — semantic tokens handle both modes */
}
<div className="bg-card text-card-foreground border" />;

{
  /* DON'T — hardcoding colors bypasses the token system */
}
<div className="bg-white dark:bg-gray-900 text-black dark:text-white" />;

{
  /* OK — when you need a modifier that isn't captured by tokens */
}
<div className="opacity-60 dark:opacity-80" />;
```

---

## Animations

`globals.css` defines keyframes used by SVG edges and status rings:

| Keyframe          | Used by                                   |
| ----------------- | ----------------------------------------- |
| `flowEdgeDash`    | `AnimatedEdge`                            |
| `flowRunningDash` | `RunningEdge`                             |
| `flowFailedDash`  | `FailedEdge`                              |
| `ringAppear`      | `StatusRing` (a ring appearing on a tick) |
| `ringFlash`       | `StatusRing` (a ring entering `failed`)   |

They are applied with arbitrary `animate-[…]` utilities. One caveat on
edges: React Flow's own stylesheet sets `stroke` and `stroke-width` on
`.react-flow__edge-path` and loads after Tailwind, so a utility that sets
either on a `BaseEdge` needs the important modifier (`stroke-[…]!`) to win.

The progress wave is **not** a keyframe animation: its outline is computed
per frame by `useWaveStreak` (see `doc/architecture.md`).

---

## Common patterns

### Forwarding `className` on every component

```tsx
export function MyComponent({ className, ...props }: MyComponentProps) {
  return <div className={cn("default-classes", className)} {...props} />;
}
```

### Radix + Tailwind (shadcn/ui style)

Radix primitives provide behavior; Tailwind provides styling:

```tsx
const TooltipContent = forwardRef<
  React.ComponentRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(
      "z-50 rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground",
      "animate-in fade-in-0 zoom-in-95",
      className,
    )}
    {...props}
  />
));
```

### Using tokens in non-Tailwind contexts

For SVG stroke/fill colors or inline styles where utilities don't apply, use the
CSS variables directly:

```ts
// Bare HSL variable (already includes hsl wrapper via @theme)
const color = "var(--color-edge-success)";

// Raw HSL triplet (when you need to compose with alpha)
const colorWithAlpha = "hsl(var(--node-success) / 0.3)";
```

### Status-aware styling with domain tokens

```tsx
<span
  className={cn(
    "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
    status === "success" && "bg-node-success/10 text-node-success ring-node-success/30",
    status === "failed" && "bg-node-failed/10 text-node-failed ring-node-failed/30",
    status === "running" && "bg-node-running/10 text-node-running ring-node-running/30",
  )}
>
  {status}
</span>
```

Or use the `statusTagVariants` CVA definition which encapsulates this pattern.

---

## Checklist for new components

1. Import `cn` from the components package.
2. Accept a `className` prop and merge it with `cn()`.
3. Use semantic tokens (`bg-card`, `text-foreground`) instead of raw colors.
4. If the component has variants, define them with CVA and export `VariantProps`.
5. Check that the component looks correct in both light and dark mode.
6. If you add a new color, register it in both `:root`/`.dark` and `@theme` in
   `globals.css`.
