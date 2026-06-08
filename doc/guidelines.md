# Development Guidelines

> See also: [Architecture](./architecture.md) | [Accessibility](./accessibility.md) | [Testing](./testing.md) | [Security](./security.md) | [Table of Contents](./README.md)

## Project Overview

This is a **pnpm monorepo** built with **React**, **TypeScript**, **shadcn/ui**, **Tailwind CSS**, and **Valtio** for state management. It targets an **enterprise banking** context — security, accessibility (WCAG 2.2 AA), and testability are hard requirements.

---

## Component Guidelines

### Component Definition (shadcn/ui Pattern)

Follow the shadcn/ui convention: use `cva` (class-variance-authority) for variant-driven styling, forward refs for DOM access, and compose from Radix UI / shadcn primitives.

#### GOOD — Full component definition

```tsx
import { forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "com.db.tws.xsight.flow.components";

// 1. Define variants with cva
const cardVariants = cva(
  // Base classes — always applied
  "rounded-lg border bg-card text-card-foreground shadow-sm transition-colors",
  {
    variants: {
      variant: {
        default: "border-border",
        outline: "border-2 border-primary",
        ghost: "border-transparent shadow-none",
        destructive: "border-destructive/50 bg-destructive/10 text-destructive",
      },
      size: {
        sm: "p-3 text-sm",
        md: "p-4 text-base",
        lg: "p-6 text-lg",
      },
      interactive: {
        true: "cursor-pointer hover:bg-accent/50 active:scale-[0.98]",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
      interactive: false,
    },
  },
);

// 2. Define props — extend HTML attributes + variant props
interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  /** Optional loading skeleton state */
  loading?: boolean;
}

// 3. Use forwardRef for DOM access
const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, size, interactive, loading, children, ...props }, ref) => {
    if (loading) {
      return <Skeleton className={cn("h-24 w-full rounded-lg", className)} />;
    }

    return (
      <div
        ref={ref}
        className={cn(cardVariants({ variant, size, interactive }), className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);
Card.displayName = "Card";

export { Card, cardVariants };
export type { CardProps };
```

#### BAD — Common anti-patterns

```tsx
// BAD: default export
export default function Card() { ... }

// BAD: inline conditional styling without cva
export function Card({ variant }: { variant: string }) {
  return (
    <div className={`p-4 ${variant === "outline" ? "border-2 border-blue-500" : "border"}`}>
      ...
    </div>
  );
}

// BAD: no forwardRef — parent components cannot access the DOM node
export function Card({ className }: { className?: string }) {
  return <div className={className}>...</div>;
}

// BAD: hardcoded colors instead of theme tokens
const cardVariants = cva("rounded-lg border bg-white text-gray-900 shadow-sm");

// BAD: using props spreading without separating custom props
export function Card(props: CardProps) {
  return <div className={props.variant === "ghost" ? "..." : "..."} {...props} />;
  // ❌ variant, size, loading leak into the DOM as invalid HTML attributes
}
```

---

### Component Props Definition

#### GOOD — Extending HTML attributes for native element wrappers

```tsx
// Extend the native element's attributes so the consumer can pass
// onClick, aria-*, data-*, className, etc. without extra plumbing.
interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

// For non-interactive containers
interface PanelProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof panelVariants> {
  collapsible?: boolean;
}
```

#### GOOD — Composition props for complex components

```tsx
// Components that compose multiple children use explicit slot props.
interface SidebarPanelProps {
  title: string;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
}

// Usage:
<SidebarPanel
  title="Node Properties"
  collapsed={isCollapsed}
  onToggle={toggleSidebar}
  actions={
    <Button variant="ghost" size="icon">
      <Settings className="h-4 w-4" />
    </Button>
  }
  footer={<span className="text-xs text-muted-foreground">3 nodes selected</span>}
>
  <NodePropertyForm node={selectedNode} onChange={onNodeUpdate} />
</SidebarPanel>;
```

#### GOOD — Discriminated union props for mutually exclusive modes

```tsx
// When a component behaves fundamentally differently based on a prop,
// use a discriminated union so TypeScript enforces correct usage.
type FlowNodeProps =
  | { type: "action"; data: ActionNodeData; onExecute: () => void }
  | { type: "condition"; data: ConditionNodeData; branches: BranchConfig[] }
  | { type: "trigger"; data: TriggerNodeData; schedule?: CronExpression };

type ToolbarItemProps =
  | { kind: "button"; label: string; icon: React.ReactNode; onClick: () => void }
  | { kind: "separator" }
  | { kind: "dropdown"; label: string; icon: React.ReactNode; items: DropdownItem[] };
```

#### BAD — Props anti-patterns

```tsx
// BAD: optional boolean soup — unclear which combinations are valid
interface BadNodeProps {
  isEditable?: boolean;
  isReadOnly?: boolean;   // conflicts with isEditable
  showHandles?: boolean;  // only relevant when isEditable is true
  size?: "sm" | "md" | "lg"; // ignored in some node types
}

// BAD: using `any`
interface BadProps {
  data: any;
  onAction: (...args: any[]) => any;
}

// BAD: string where union is appropriate
interface BadProps {
  variant: string;  // no autocomplete, no type safety
  size: string;
}

// BAD: inline prop type instead of named interface
export function Card({ title, size }: { title: string; size: "sm" | "lg" }) { ... }
// ✅ GOOD: named interface so it can be exported and reused
interface CardProps { title: string; size: "sm" | "lg" }
export function Card({ title, size }: CardProps) { ... }
```

---

### Composing shadcn/ui Primitives

#### GOOD — Build on top of existing primitives

```tsx
import { Button } from "com.db.tws.xsight.flow.components";
import { Tooltip, TooltipContent, TooltipTrigger } from "com.db.tws.xsight.flow.components";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "com.db.tws.xsight.flow.components";
import { cn } from "com.db.tws.xsight.flow.components";
import { surfaceVariants, stackVariants } from "com.db.tws.xsight.flow.components";

// --- Toolbar built from shadcn/ui primitives ---

interface ToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
}

const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(
  ({ className, orientation = "horizontal", children, ...props }, ref) => (
    <div
      ref={ref}
      role="toolbar"
      aria-orientation={orientation}
      className={cn(
        surfaceVariants({ elevation: "flat", padding: "sm" }),
        "flex items-center gap-1",
        orientation === "vertical" && "flex-col",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  ),
);
Toolbar.displayName = "Toolbar";

// --- Toolbar button with tooltip ---

interface ToolbarButtonProps extends React.ComponentProps<typeof Button> {
  tooltip: string;
}

export function ToolbarButton({ tooltip, children, ...props }: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}

// --- Node context menu composed from DropdownMenu ---

interface NodeContextMenuProps {
  onDuplicate: () => void;
  onDelete: () => void;
  onDisconnect: () => void;
  children: React.ReactNode;
}

export function NodeContextMenu({
  onDuplicate,
  onDelete,
  onDisconnect,
  children,
}: NodeContextMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={onDuplicate}>
          <Copy className="mr-2 h-4 w-4" /> Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDisconnect}>
          <Unlink className="mr-2 h-4 w-4" /> Disconnect
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2 className="mr-2 h-4 w-4" /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { Toolbar };
```

#### BAD — Reimplementing what shadcn/ui already provides

```tsx
// BAD: hand-rolling a tooltip instead of composing shadcn/ui Tooltip
export function ToolbarButton({
  tooltip,
  children,
}: {
  tooltip: string;
  children: React.ReactNode;
}) {
  const [show, setShow] = useState(false);
  return (
    <div
      className="relative"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <button className="rounded p-1.5 hover:bg-gray-100">{children}</button>
      {show && (
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 rounded bg-black px-2 py-1 text-xs text-white">
          {tooltip}
        </div>
      )}
    </div>
  );
  // ❌ no keyboard support, no portal, no delay, hardcoded colors, no a11y
}

// BAD: hand-rolling a dropdown instead of composing shadcn/ui DropdownMenu
export function NodeMenu({ onDelete }: { onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}>...</button>
      {open && (
        <div className="absolute right-0 top-full z-50 rounded border bg-white p-1 shadow">
          <button
            onClick={onDelete}
            className="block w-full px-3 py-1 text-left text-red-600 hover:bg-gray-100"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
  // ❌ no focus management, no click-outside, no keyboard nav, hardcoded colors, no a11y
}

// BAD: wrapping a shadcn/ui component but killing its flexibility
export function IconButton({ icon }: { icon: React.ReactNode }) {
  return (
    <Button variant="ghost" size="icon">
      {icon}
    </Button>
  );
  // ❌ lost: onClick, disabled, className, aria-label, asChild, tooltip support
}
```

---

### Separating Business Logic from Presentation

#### GOOD

```tsx
// hooks/use-node-panel.ts — ALL logic lives here
export function useNodePanel(nodeId: string) {
  const { nodes, updateNode, removeNode } = useInternalFlow();
  const { sendEvent } = useMessageService();

  const node = useMemo(() => nodes.find((n) => n.id === nodeId) ?? null, [nodes, nodeId]);

  const updateLabel = useCallback(
    (label: string) => {
      updateNode(nodeId, { data: { ...node?.data, label } });
      sendEvent({ type: "NODE_UPDATED", payload: { id: nodeId, data: { label } } });
    },
    [nodeId, node, updateNode, sendEvent],
  );

  const updatePosition = useCallback(
    (position: { x: number; y: number }) => {
      updateNode(nodeId, { position });
      sendEvent({ type: "NODE_MOVED", payload: { nodeId, position } });
    },
    [nodeId, updateNode, sendEvent],
  );

  const deleteNode = useCallback(() => {
    removeNode(nodeId);
    sendEvent({ type: "NODE_DELETED", payload: { nodeId } });
  }, [nodeId, removeNode, sendEvent]);

  return { node, updateLabel, updatePosition, deleteNode };
}

// components/node-panel.tsx — ONLY presentation
export function NodePanel({ nodeId }: NodePanelProps) {
  const { node, updateLabel, deleteNode } = useNodePanel(nodeId);

  if (!node) return <EmptyState message="Select a node to edit" />;

  return (
    <div className={stackVariants({ direction: "col", gap: "md" })}>
      <div className={stackVariants({ direction: "row", justify: "between", align: "center" })}>
        <h3 className={headingVariants({ level: "h4" })}>Node Properties</h3>
        <Button variant="ghost" size="icon" onClick={deleteNode}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <div className={stackVariants({ direction: "col", gap: "sm" })}>
        <Label htmlFor="node-label">Label</Label>
        <Input
          id="node-label"
          value={node.data.label}
          onChange={(e) => updateLabel(e.target.value)}
        />
      </div>
      <NodeTypeBadge type={node.type} />
    </div>
  );
}
```

#### GOOD — Provider with hook

```tsx
// hooks/use-theme-state.ts — ALL logic lives here
export function useThemeState(defaultTheme: string) {
  const [theme, setTheme] = useState(() => localStorage.getItem("flow-theme") || defaultTheme);

  useEffect(() => {
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
    localStorage.setItem("flow-theme", theme);
  }, [theme]);

  return { theme, setTheme };
}

// components/theme-provider.tsx — ONLY context wiring
export function ThemeProvider({ children, defaultTheme = "light" }: ThemeProviderProps) {
  const value = useThemeState(defaultTheme);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
```

> **Rule:** Even providers follow the render-only principle. The component creates the context
> wrapper; all `useState`, `useEffect`, and derived values live in a custom hook.

#### BAD

```tsx
// BAD: everything in one component
export function NodePanel({ nodeId }: { nodeId: string }) {
  const [node, setNode] = useState(null);
  const { nodes } = useInternalFlow();
  const { sendEvent } = useMessageService();

  useEffect(() => {
    setNode(nodes.find((n) => n.id === nodeId) ?? null);
  }, [nodes, nodeId]);

  const handleLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const updated = { ...node, data: { ...node.data, label: e.target.value } };
    setNode(updated);
    sendEvent({ type: "NODE_UPDATED", payload: { id: nodeId, data: { label: e.target.value } } });
  };

  const handleDelete = () => {
    sendEvent({ type: "NODE_DELETED", payload: { id: nodeId } });
  };

  if (!node) return <div>No node selected</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* ❌ inline styles, ❌ business logic in component, ❌ duplicating state from context */}
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h3 style={{ fontWeight: 600 }}>Node Properties</h3>
        <button onClick={handleDelete} style={{ color: "red" }}>
          Delete
        </button>
        {/* ❌ raw <button> instead of shadcn Button, ❌ hardcoded color */}
      </div>
      <label>Label</label>
      <input value={node.data.label} onChange={handleLabelChange} />
      {/* ❌ raw <input> instead of shadcn Input, ❌ no htmlFor/id */}
    </div>
  );
}
```

#### GOOD — Editor toolbar with hook

```tsx
// hooks/use-editor-toolbar.ts
export function useEditorToolbar() {
  const { mode, setMode } = useEditor();
  const { undo, redo, canUndo, canRedo } = useHistory();
  const { zoomIn, zoomOut, fitView } = useViewport();

  return { mode, setMode, undo, redo, canUndo, canRedo, zoomIn, zoomOut, fitView };
}

// components/editor-toolbar.tsx
export function EditorToolbar() {
  const { mode, setMode, undo, redo, canUndo, canRedo, zoomIn, zoomOut, fitView } =
    useEditorToolbar();

  return (
    <Toolbar className="border-b">
      <ToolbarButton tooltip="Select" onClick={() => setMode("select")}>
        <MousePointer className={cn("h-4 w-4", mode === "select" && "text-primary")} />
      </ToolbarButton>
      <ToolbarButton tooltip="Pan" onClick={() => setMode("pan")}>
        <Hand className={cn("h-4 w-4", mode === "pan" && "text-primary")} />
      </ToolbarButton>
      <Separator orientation="vertical" className="mx-1 h-6" />
      <ToolbarButton tooltip="Undo" onClick={undo} disabled={!canUndo}>
        <Undo2 className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton tooltip="Redo" onClick={redo} disabled={!canRedo}>
        <Redo2 className="h-4 w-4" />
      </ToolbarButton>
      <Separator orientation="vertical" className="mx-1 h-6" />
      <ToolbarButton tooltip="Zoom in" onClick={zoomIn}>
        <ZoomIn className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton tooltip="Zoom out" onClick={zoomOut}>
        <ZoomOut className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton tooltip="Fit view" onClick={fitView}>
        <Maximize className="h-4 w-4" />
      </ToolbarButton>
    </Toolbar>
  );
}
```

#### BAD — Toolbar with inline logic

```tsx
// BAD: all logic inlined, raw elements, hardcoded styles
export function EditorToolbar() {
  const [mode, setMode] = useState("select");
  const [history, setHistory] = useState<any[]>([]); // ❌ any
  const [historyIndex, setHistoryIndex] = useState(-1);

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      // ❌ complex undo logic directly in component
    }
  };

  return (
    <div style={{ display: "flex", gap: 4, padding: 8, borderBottom: "1px solid #e5e7eb" }}>
      {/* ❌ inline styles, ❌ hardcoded border color */}
      <button
        onClick={() => setMode("select")}
        style={{ background: mode === "select" ? "#3b82f6" : "transparent" }}
      >
        {/* ❌ hardcoded active color, ❌ no tooltip, ❌ raw button */}
        Select
      </button>
      <button onClick={handleUndo} disabled={historyIndex <= 0}>
        Undo
      </button>
    </div>
  );
}
```

---

## Shared Tailwind Styles (Enterprise Reuse)

### Using `cva` for Reusable Style Definitions

Define shared variant-based styles in dedicated files so multiple components reuse the same visual language.

```tsx
// packages/components/lib/styles/layout.ts
import { cva } from "class-variance-authority";

/** Shared page section wrapper */
export const sectionVariants = cva("w-full", {
  variants: {
    spacing: {
      none: "p-0",
      sm: "px-4 py-3",
      md: "px-6 py-4",
      lg: "px-8 py-6",
      xl: "px-10 py-8",
    },
    maxWidth: {
      sm: "mx-auto max-w-screen-sm",
      md: "mx-auto max-w-screen-md",
      lg: "mx-auto max-w-screen-lg",
      xl: "mx-auto max-w-screen-xl",
      full: "max-w-full",
    },
  },
  defaultVariants: {
    spacing: "md",
    maxWidth: "xl",
  },
});

/** Shared flex stack — replaces ad-hoc flex + gap combos */
export const stackVariants = cva("flex", {
  variants: {
    direction: {
      row: "flex-row",
      col: "flex-col",
    },
    align: {
      start: "items-start",
      center: "items-center",
      end: "items-end",
      stretch: "items-stretch",
    },
    justify: {
      start: "justify-start",
      center: "justify-center",
      end: "justify-end",
      between: "justify-between",
    },
    gap: {
      none: "gap-0",
      xs: "gap-1",
      sm: "gap-2",
      md: "gap-4",
      lg: "gap-6",
      xl: "gap-8",
    },
  },
  defaultVariants: {
    direction: "col",
    align: "stretch",
    justify: "start",
    gap: "md",
  },
});
```

```tsx
// packages/components/lib/styles/typography.ts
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
      xs: "text-xs",
      sm: "text-sm",
      base: "text-base",
      lg: "text-lg",
    },
    color: {
      default: "text-foreground",
      muted: "text-muted-foreground",
      primary: "text-primary",
      destructive: "text-destructive",
    },
    weight: {
      normal: "font-normal",
      medium: "font-medium",
      semibold: "font-semibold",
      bold: "font-bold",
    },
  },
  defaultVariants: {
    size: "base",
    color: "default",
    weight: "normal",
  },
});
```

```tsx
// packages/components/lib/styles/surfaces.ts
import { cva } from "class-variance-authority";

/** Enterprise panel / card surface */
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

/** Status badge — used across tables, lists, and detail views */
export const statusVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      status: {
        active: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        inactive: "bg-muted text-muted-foreground",
        pending: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        error: "bg-destructive/10 text-destructive",
      },
    },
    defaultVariants: {
      status: "active",
    },
  },
);
```

#### GOOD — Using shared styles in components

```tsx
import { cn } from "com.db.tws.xsight.flow.components";
import {
  surfaceVariants,
  stackVariants,
  headingVariants,
  statusVariants,
} from "com.db.tws.xsight.flow.components";

// --- Flow node card using shared styles ---

interface FlowNodeCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof surfaceVariants> {
  label: string;
  type: string;
  status: "active" | "inactive" | "pending" | "error";
  selected?: boolean;
}

export const FlowNodeCard = forwardRef<HTMLDivElement, FlowNodeCardProps>(
  ({ className, label, type, status, selected, elevation, padding, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        surfaceVariants({ elevation, padding }),
        selected && "ring-2 ring-primary",
        className,
      )}
      {...props}
    >
      <div className={stackVariants({ direction: "col", gap: "sm" })}>
        <div className={stackVariants({ direction: "row", justify: "between", align: "center" })}>
          <h4 className={headingVariants({ level: "h4" })}>{label}</h4>
          <span className={statusVariants({ status })}>{status}</span>
        </div>
        <p className="text-xs text-muted-foreground">{type}</p>
      </div>
    </div>
  ),
);
FlowNodeCard.displayName = "FlowNodeCard";

// --- Sidebar panel using shared styles ---

export const SidebarSection = forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof surfaceVariants>
>(({ className, children, elevation = "flat", padding = "md", ...props }, ref) => (
  <div
    ref={ref}
    className={cn(surfaceVariants({ elevation, padding }), "border-b last:border-b-0", className)}
    {...props}
  >
    {children}
  </div>
));
SidebarSection.displayName = "SidebarSection";
```

#### BAD — Duplicating styles across components

```tsx
// BAD: same surface styles copy-pasted in every component
export function FlowNodeCard() {
  return <div className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm">...</div>;
}
export function SidebarSection() {
  return <div className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm">...</div>;
}
export function ToolbarPanel() {
  // ❌ Someone forgot shadow-sm — now it looks different
  return <div className="rounded-lg border bg-card p-4 text-card-foreground">...</div>;
}

// BAD: one-off Tailwind @apply in CSS files
// styles/node-card.css
// .node-card { @apply rounded-lg border bg-card p-4 shadow-sm; }
// ❌ Breaks the Tailwind-only rule, not type-safe, no variants
```

---

### Shared Style File Structure

```
packages/components/lib/styles/
├── index.ts            # barrel export
├── layout.ts           # sectionVariants, stackVariants, containerVariants
├── typography.ts       # headingVariants, textVariants, labelVariants
├── surfaces.ts         # surfaceVariants, statusVariants
└── interactive.ts      # focusRingVariants, disabledVariants
```

All variant definitions are exported from `com.db.tws.xsight.flow.components` and available to any package that depends on it.

---

### `cn()` Utility — Merge & Override Pattern

The `cn()` function (clsx + tailwind-merge) is the standard way to combine base styles with consumer overrides:

```tsx
// GOOD: consumer can override any base class
<Card className="shadow-lg p-8" />
// tailwind-merge deduplicates: shadow-sm from cva → overridden to shadow-lg

// GOOD: conditional additions
<div className={cn(
  surfaceVariants({ elevation: "low" }),
  isSelected && "ring-2 ring-primary",
  isDisabled && "pointer-events-none opacity-50",
  className  // always spread consumer className last
)} />

// BAD: string concatenation — duplicates are not resolved
<div className={`${surfaceVariants({ elevation: "low" })} ${className}`} />
// ❌ if className contains "shadow-lg" you get both shadow-sm AND shadow-lg
```

---

## Component Guidelines — Summary

### DO

- **Separate business logic from presentation.** Components MUST contain only custom hook calls and a JSX return. All `useState`, `useEffect`, `useRef`, `useCallback`, `useMemo`, computed values, and side effects live in custom hooks — never directly in a component body. This applies equally to providers, factories, and regular components.
- **Use `cva` for all variant-driven styling.** Define base + variants, use `cn()` to merge with `className`.
- **Extend native HTML attributes** (`React.HTMLAttributes`, `React.ButtonHTMLAttributes`, etc.) in prop interfaces so consumers get full DOM access.
- **Use `forwardRef`** on all components that render a single DOM element.
- **Use shadcn/ui primitives** as building blocks. Compose, don't reimplement.
- **Use Tailwind CSS exclusively for styling.** All styles must be expressed as Tailwind utility classes.
- **Use semantic Tailwind theme tokens** (`bg-background`, `text-foreground`, `border-border`, `bg-primary`, etc.) to ensure theming support.
- **Co-locate hooks with their components.** Place hooks in a `hooks/` directory adjacent to the components that use them.
- **Export explicit public APIs.** Each package must have a barrel `index.ts` that explicitly exports its public surface.
- **Write components as named function declarations.** Use `forwardRef` wrapper when DOM access is needed.
- **Define props as a named `interface`** directly above the component. Export the interface alongside the component.
- **Use discriminated union props** when a component has mutually exclusive modes.
- **Reuse shared style definitions** from `com.db.tws.xsight.flow.components/lib/styles/` (`surfaceVariants`, `stackVariants`, `headingVariants`, etc.) instead of duplicating Tailwind classes.
- **Always spread `className` last** inside `cn()` so consumers can override base styles.
- **Keep components small and composable.** If a component exceeds ~100 lines, break it into smaller sub-components.

### DO NOT

- **Do NOT put logic in components.** No `useState`, `useEffect`, `useRef`, `useCallback`, `useMemo`, `fetch`, direct state mutations, intermediate variables, or computed values inside component bodies. Components call custom hooks and return JSX — nothing else.

```tsx
// BAD
export function UserList() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then(setUsers);
  }, []);
  const filtered = users.filter((u) => u.active);
  return (
    <ul>
      {filtered.map((u) => (
        <li key={u.id}>{u.name}</li>
      ))}
    </ul>
  );
}

// GOOD
export function UserList() {
  const { activeUsers } = useUserList();
  return (
    <ul>
      {activeUsers.map((u) => (
        <li key={u.id}>{u.name}</li>
      ))}
    </ul>
  );
}
```

- **Do NOT use CSS modules, styled-components, inline styles, `@apply`, or any CSS-in-JS solution.** Tailwind utility classes and `cva` are the only permitted styling approaches.

```tsx
// BAD
<div style={{ display: "flex", padding: 16 }}>
// BAD
import styles from "./component.module.css";
// BAD
const StyledDiv = styled.div`display: flex;`;
// BAD
.card { @apply rounded-lg border p-4; }

// GOOD
<div className="flex p-4">
// GOOD
const cardVariants = cva("rounded-lg border p-4", { variants: { ... } });
```

- **Do NOT use hardcoded color values.** Always use Tailwind theme tokens for colors.

```tsx
// BAD
<div className="bg-[#1a1a2e] text-[#ffffff]">
// BAD
<div className="bg-white text-gray-900 dark:bg-gray-950 dark:text-white">

// GOOD
<div className="bg-background text-foreground">
```

- **Do NOT duplicate Tailwind class strings across components.** Extract them into a shared `cva` definition.

- **Do NOT install UI libraries alongside shadcn/ui.** Do not add Material UI, Ant Design, Chakra, or other component libraries.

- **Do NOT reimplement what shadcn/ui provides.** If shadcn/ui has a Tooltip, DropdownMenu, Popover, Select, etc. — use it.

- **Do NOT create wrapper components that strip prop flexibility.** If you wrap a shadcn/ui `Button`, pass through all its props.

```tsx
// BAD — kills variant, size, disabled, asChild, className, onClick, aria-*
export function NodeActionButton({ icon }: { icon: React.ReactNode }) {
  return (
    <Button variant="ghost" size="icon">
      {icon}
    </Button>
  );
}

// GOOD — preserves full API, adds sensible defaults for the editor context
interface NodeActionButtonProps extends React.ComponentProps<typeof Button> {}

export function NodeActionButton({ children, ...props }: NodeActionButtonProps) {
  return (
    <Button variant="ghost" size="icon" {...props}>
      {children}
    </Button>
  );
}
```

- **Do NOT use `default` exports.** All exports must be named exports.

- **Do NOT use `any` type.** Use `unknown` when the type is truly unknown, and narrow it down.

- **Do NOT mutate props or state directly.**

- **Do NOT use `index` as a `key` in lists** unless the list is static and never reordered.

- **Do NOT use inline prop types** (`{ title: string }`) — always define a named interface.

---

## Theming

### Theme Architecture

The project uses a **CSS custom properties + Tailwind** theming system, powered by shadcn/ui's theme conventions.

Theme tokens are defined as CSS custom properties in the root CSS file:

```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 240 10% 3.9%;
    --primary: 240 5.9% 10%;
    --primary-foreground: 0 0% 98%;
    --secondary: 240 4.8% 95.9%;
    --secondary-foreground: 240 5.9% 10%;
    --muted: 240 4.8% 95.9%;
    --muted-foreground: 240 3.8% 46.1%;
    --accent: 240 4.8% 95.9%;
    --accent-foreground: 240 5.9% 10%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 0 0% 98%;
    --border: 240 5.9% 90%;
    --input: 240 5.9% 90%;
    --ring: 240 5.9% 10%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 240 10% 3.9%;
    --foreground: 0 0% 98%;
    --primary: 0 0% 98%;
    --primary-foreground: 240 5.9% 10%;
    /* ... dark variants */
  }
}
```

### Theme Guidelines

- All color usage in components must reference theme tokens via Tailwind classes (`bg-primary`, `text-muted-foreground`, etc.).
- Theme switching is handled via a `ThemeProvider` in `@packages/components` that toggles a `dark` class on the root element.
- Custom themes can be added by defining additional CSS custom property sets (e.g., `.theme-blue`, `.theme-green`).
- The `apps/main` application is responsible for loading the theme provider and persisting the user's theme preference.

---

## State Management — Valtio

### Why Valtio

Valtio is the **only permitted state management library** in this project. It provides proxy-based reactive state that is mutable by design, simple to reason about, and performs automatic render optimization via `useSnapshot()`.

**Do NOT use** Redux, Zustand, Jotai, MobX, React Context for state management (Context is only for dependency injection — providers, services, iframe bridge — not for application state).

### Store Architecture

#### File Structure

Each domain has its own store module under a `stores/` directory:

```
packages/editor/src/stores/
├── index.ts                 # barrel export
├── editor.store.ts          # editor mode, selection, toolbar config
├── flow.store.ts            # nodes, edges, viewport
├── history.store.ts         # undo/redo stack
└── actions/                 # cross-store composite actions
    ├── index.ts
    ├── delete-node.action.ts
    └── sync-from-iframe.action.ts
```

#### GOOD — Defining a store

Each store file exports: (1) the proxy state, (2) **actions** as plain functions, and (3) **helper functions** for derived values.

```tsx
// packages/editor/src/stores/flow.store.ts
import { proxy } from "valtio";
import type { FlowNode, FlowEdge, Viewport } from "com.db.tws.xsight.flow.core";

// 1. State — single proxy object, strictly typed
interface FlowState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport: Viewport;
  selectedNodeIds: Set<string>;
}

export const flowState = proxy<FlowState>({
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  selectedNodeIds: new Set(),
});

// 2. Derived state helpers — used in hooks with useMemo
export function getSelectedNodes(state: FlowState): FlowNode[] {
  return state.nodes.filter((n) => state.selectedNodeIds.has(n.id));
}

export function getHasSelection(state: FlowState): boolean {
  return state.selectedNodeIds.size > 0;
}

// 3. Actions — plain functions that mutate the proxy directly
export function addNode(node: FlowNode) {
  flowState.nodes.push(node);
}

export function removeNode(nodeId: string) {
  const index = flowState.nodes.findIndex((n) => n.id === nodeId);
  if (index !== -1) flowState.nodes.splice(index, 1);
  flowState.edges = flowState.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
  flowState.selectedNodeIds.delete(nodeId);
}

export function updateNodePosition(nodeId: string, position: { x: number; y: number }) {
  const node = flowState.nodes.find((n) => n.id === nodeId);
  if (node) node.position = position;
}

export function selectNodes(nodeIds: string[]) {
  flowState.selectedNodeIds = new Set(nodeIds);
}

export function setViewport(viewport: Viewport) {
  flowState.viewport = viewport;
}

export function resetFlow() {
  flowState.nodes = [];
  flowState.edges = [];
  flowState.selectedNodeIds = new Set();
  flowState.viewport = { x: 0, y: 0, zoom: 1 };
}
```

#### BAD — Store anti-patterns

```tsx
// BAD: store as a class with this-binding issues
class FlowStore {
  nodes = proxy<FlowNode[]>([]);
  addNode(node: FlowNode) {
    this.nodes.push(node); // ❌ `this` is lost when destructured
  }
}

// BAD: giant monolith store with every domain in one object
export const appState = proxy({
  flow: { nodes: [], edges: [] },
  editor: { mode: "select", toolbar: {} },
  sidebar: { open: true, tab: "properties" },
  history: { past: [], future: [] },
  auth: { user: null, token: "" },
  // ❌ single proxy = every useSnapshot() subscribes to everything
});

// BAD: mixing React state with valtio
export function useNodes() {
  const [localNodes, setLocalNodes] = useState([]); // ❌ duplicating valtio state
  const snap = useSnapshot(flowState);
  useEffect(() => {
    setLocalNodes([...snap.nodes]); // ❌ unnecessary sync
  }, [snap.nodes]);
  return localNodes;
}

// BAD: mutating snapshot instead of proxy
export function useNodeActions() {
  const snap = useSnapshot(flowState);
  const remove = (id: string) => {
    snap.nodes = snap.nodes.filter((n) => n.id !== id); // ❌ snapshot is readonly
  };
  return { remove };
}

// BAD: actions defined inside hooks — recreated every render
export function useFlowActions() {
  const addNode = useCallback((node: FlowNode) => {
    flowState.nodes.push(node); // ❌ works but wasteful — this never changes
  }, []);
  return { addNode };
}
```

---

### Editing nodes & edges through the Properties panel

The right-hand Properties panel reuses one render layer (`PropertyRow` / `PropertyEntry` / the shared form body in `properties-form.tsx`) for both nodes and edges. To add an editable field:

- **Node field** → extend `usePropertiesForm` (`top:*` for first-class node fields; the shared `data:*` rows cover anything under `node.data`).
- **Edge field** → extend `useEdgePropertiesForm` (an edge has a single first-class field today, `label`). Never fork `PropertyRow`.

Round-trip every edit through a single store write function (`updateNodeProperties` / `updateEdgeLabel`) that emits the matching host event (`NODE_UPDATED` / `EDGE_UPDATED`). Selection is mutually exclusive via the `selectNode` / `selectEdge` setters in `selection.store.ts`; the sidebar only reads. To render a value _on the canvas edge_, use the shared `<EdgeLabel>` — it is mounted in every edge render path (`AnimatedEdge`, `FailedEdge`, and the `createStatusEdge` factory), so all edge types inherit it; never paste rendering into a single edge component.

#### Gotcha — return a plain copy for host events

valtio **deep-proxies any object you store, mutating its nested objects into proxies in place.** If a store write returns the same object it stored, the returned value's nested fields (e.g. `edge.data.routing`) are now proxies, and `postMessage` / `structuredClone` throws `"could not be cloned"` when the editor posts the event to the host. Always return a **separate deep-plain clone**, not the stored object:

```ts
// GOOD — the stored object and the returned/posted object are independent
flowState.edges = flowState.edges.map((e) => {
  if (e.id !== edgeId) return e;
  const next = { ...e, label: label || undefined };
  updated = clone(next); // separate plain copy; valtio can't re-proxy it
  return next; // stored — valtio deep-proxies this one
});
return updated;

// BAD — returns the object valtio re-proxies in place → postMessage throws
const next = clone({ ...e, label });
updated = next;
return next; // ❌ `updated.data` becomes a proxy after the store assignment
```

---

### Consuming Stores in React

#### GOOD — `useSnapshot()` in hooks, hooks in components

```tsx
// hooks/use-flow-canvas.ts
import { useSnapshot } from "valtio";
import { useMemo } from "react";
import {
  flowState,
  getHasSelection,
  selectNodes,
  setViewport,
} from "com.db.tws.xsight.flow.editor/stores";

export function useFlowCanvas() {
  const snap = useSnapshot(flowState);
  const hasSelection = useMemo(() => getHasSelection(snap), [snap]);

  return {
    nodes: snap.nodes,
    edges: snap.edges,
    viewport: snap.viewport,
    hasSelection,
    selectNodes,
    setViewport,
  };
  //       ↑ readonly snapshots (nodes/edges/viewport from FlowData)      ↑ actions (plain functions, stable refs)
}

// components/flow-canvas.tsx — ONLY presentation
export function FlowCanvas() {
  const { nodes, edges, viewport, selectNodes, setViewport } = useFlowCanvas();

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      defaultViewport={viewport}
      onSelectionChange={({ nodes }) => selectNodes(nodes.map((n) => n.id))}
      onViewportChange={setViewport}
    />
  );
}
```

#### GOOD — Fine-grained subscriptions for performance

```tsx
// hooks/use-node-label.ts
// Subscribe to a single node's label — only re-renders when THAT label changes
import { useSnapshot } from "valtio";
import { flowState, updateNodeLabel } from "com.db.tws.xsight.flow.editor/stores";

export function useNodeLabel(nodeId: string) {
  const snap = useSnapshot(flowState);
  const node = snap.nodes.find((n) => n.id === nodeId);

  return {
    label: node?.data.label ?? "",
    setLabel: (label: string) => updateNodeLabel(nodeId, label),
  };
}
```

#### BAD — Consuming stores directly in components

```tsx
// BAD: useSnapshot directly in the component, business logic mixed in
export function FlowCanvas() {
  const snap = useSnapshot(flowState);
  const derived = useSnapshot(flowDerived);

  const handleSelect = (ids: string[]) => {
    selectNodes(ids);
    if (ids.length === 1) {
      // ❌ business logic in component
      const node = snap.nodes.find((n) => n.id === ids[0]);
      if (node?.type === "trigger") openSidebarTab("trigger-config");
    }
  };

  return <ReactFlow nodes={snap.nodes} edges={snap.edges} onSelectionChange={handleSelect} />;
}

// BAD: subscribing to entire store when you only need one field
export function NodeCount() {
  const snap = useSnapshot(flowState); // ❌ re-renders on ANY flowState change
  return <span>{snap.nodes.length}</span>;
}

// GOOD: use a focused hook with narrow subscription
export function useNodeCount() {
  const snap = useSnapshot(flowState);
  return snap.nodes.length;
}
```

---

### Store Composition and Cross-Store Communication

#### GOOD — Actions that coordinate across stores

```tsx
// packages/editor/src/stores/actions/delete-node.action.ts
import { flowState, removeNode } from "../flow.store";
import { pushHistory } from "../history.store";
import { editorState } from "../editor.store";

/**
 * Composite action: deletes a node and records it in undo history.
 * Actions can read/write any store — stores themselves stay decoupled.
 */
export function deleteNodeWithHistory(nodeId: string) {
  const node = flowState.nodes.find((n) => n.id === nodeId);
  if (!node) return;

  const connectedEdges = flowState.edges.filter((e) => e.source === nodeId || e.target === nodeId);

  // Record for undo before mutating
  pushHistory({
    type: "DELETE_NODE",
    data: { node, edges: connectedEdges },
  });

  removeNode(nodeId);

  // Clear selection if the deleted node was selected
  if (editorState.selectedNodeId === nodeId) {
    editorState.selectedNodeId = null;
  }
}
```

#### GOOD — File structure for composite actions

```
packages/editor/src/stores/
├── actions/                      # cross-store composite actions
│   ├── index.ts
│   ├── delete-node.action.ts
│   ├── paste-nodes.action.ts
│   └── sync-from-iframe.action.ts
├── editor.store.ts               # single-domain stores
├── flow.store.ts
├── history.store.ts
└── index.ts
```

#### BAD — Tight coupling between stores

```tsx
// BAD: store A directly imports and mutates store B at the module level
// flow.store.ts
import { editorState } from "./editor.store";

export function removeNode(nodeId: string) {
  flowState.nodes = flowState.nodes.filter((n) => n.id !== nodeId);
  editorState.selectedNodeId = null; // ❌ flow store reaching into editor store
  // Now flow.store.ts can't be tested or used without editor.store.ts
}
```

---

### Subscribing to Store Changes Outside React

#### GOOD — `subscribe()` for side effects and iframe sync

```tsx
// packages/editor/src/services/iframe-sync.service.ts
import { subscribe } from "valtio";
import { flowState } from "../stores/flow.store";
import type { MessageReceiverService } from "./message-receiver.service";

/**
 * Subscribes to flow state changes and sends events to the host.
 * Runs outside of React — no hooks, no components.
 */
export function createIframeSyncService(service: MessageReceiverService) {
  const unsubscribe = subscribe(flowState, () => {
    service.sendEvent({
      type: "FLOW_UPDATED",
      payload: {
        nodes: flowState.nodes,
      },
    });
  });

  return { dispose: unsubscribe };
}
```

#### GOOD — `subscribeKey()` for targeted side effects

```tsx
import { subscribeKey } from "valtio/utils";
import { editorState } from "../stores/editor.store";

// Only fires when `mode` changes, not on any other editorState mutation
const unsubscribe = subscribeKey(editorState, "mode", (mode) => {
  console.debug(`Editor mode changed to: ${mode}`);
});
```

---

### Valtio with `proxyMap` and `proxySet`

#### GOOD — Use `proxyMap` / `proxySet` for reactive collections

```tsx
import { proxyMap, proxySet } from "valtio/utils";

interface EditorState {
  mode: "select" | "pan" | "connect";
  selectedNodeId: string | null;
  expandedPanels: Set<string>; // ✅ proxySet for reactive Set
  nodeMetadata: Map<string, NodeMeta>; // ✅ proxyMap for reactive Map
}

export const editorState = proxy<EditorState>({
  mode: "select",
  selectedNodeId: null,
  expandedPanels: proxySet(new Set(["properties"])),
  nodeMetadata: proxyMap(new Map()),
});

// Actions work naturally with Set/Map methods
export function togglePanel(panelId: string) {
  if (editorState.expandedPanels.has(panelId)) {
    editorState.expandedPanels.delete(panelId);
  } else {
    editorState.expandedPanels.add(panelId);
  }
}

export function setNodeMeta(nodeId: string, meta: NodeMeta) {
  editorState.nodeMetadata.set(nodeId, meta);
}
```

#### BAD — Using plain Set/Map in proxy

```tsx
// BAD: plain Set/Map are not reactive inside proxy
export const editorState = proxy({
  expandedPanels: new Set(["properties"]), // ❌ mutations won't trigger re-renders
  nodeMetadata: new Map(), // ❌ .set() / .delete() won't be tracked
});
```

---

### Valtio Rules — Summary

| Rule                                         | Description                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **One store per domain**                     | Split state by concern: `flow.store.ts`, `editor.store.ts`, `history.store.ts`. Never a single monolith.       |
| **Actions are plain exported functions**     | Not methods on a class. Not defined inside hooks. Always importable and testable.                              |
| **Derived state via helper functions**       | Computed values belong in helper functions consumed by hooks with `useMemo`, not inlined in components.        |
| **`useSnapshot()` only in hooks**            | Components consume stores through custom hooks, never directly.                                                |
| **Narrow subscriptions**                     | Subscribe to the smallest possible slice. Use per-field hooks to avoid over-rendering.                         |
| **Mutate the proxy, read the snapshot**      | Write to `flowState.nodes.push(...)`. Read from `useSnapshot(flowState).nodes`. Never mutate a snapshot.       |
| **Cross-store logic in action files**        | Composite actions that touch multiple stores live in `stores/actions/`. Individual stores stay decoupled.      |
| **`subscribe()` for non-React side effects** | Iframe sync, logging, persistence — use `subscribe()` / `subscribeKey()` outside of React.                     |
| **`proxyMap` / `proxySet` for collections**  | Always use `proxyMap()` and `proxySet()` instead of plain `Map` / `Set` inside proxy state.                    |
| **No other state management libraries**      | No Redux, Zustand, Jotai, MobX. React Context is for DI only (providers, services), not for application state. |

---

## Hooks Guidelines

- Name hooks with the `use` prefix: `useAuth`, `useDocument`, `useEditorState`.
- Hooks are the **bridge between valtio stores and React components**. They call `useSnapshot()`, combine data from multiple stores/derived state, and return a typed object.
- Hooks must be the **sole location** for: store subscriptions, computed presentation logic, and event handler definitions that components consume.
- Keep hooks focused on a single responsibility. Compose smaller hooks into larger ones if needed.
- **Actions are NOT defined inside hooks.** Import actions from store files — they are stable function references and do not need `useCallback`.
- Hooks should return a well-typed object (not an array) for readability.

```tsx
// GOOD — hook bridges valtio to React, actions imported from store
import { useSnapshot } from "valtio";
import { editorState, setMode, togglePanel } from "../stores/editor.store";

export function useEditorSidebar() {
  const { mode, expandedPanels, selectedNodeId } = useSnapshot(editorState);

  return { mode, expandedPanels, selectedNodeId, setMode, togglePanel };
  //       ↑ reactive snapshots                    ↑ stable imported actions
}

// BAD — action defined inside hook
export function useEditorSidebar() {
  const snap = useSnapshot(editorState);
  const setMode = useCallback((m: string) => {
    // ❌ unnecessary, wasteful
    editorState.mode = m;
  }, []);
  return { ...snap, setMode };
}
```

---

## Package Guidelines

- Each package must have its own `package.json` and `tsconfig.json`.
- Use workspace protocol for internal dependencies: `"com.db.tws.xsight.flow.core": "workspace:*"`.
- Shared TypeScript config is extended from the root `tsconfig.base.json`.
- Packages must not have circular dependencies.
- Package names follow the pattern `com.db.tws.xsight.flow.<package-name>`.

---

## General TypeScript Guidelines

- Enable `strict` mode in all `tsconfig.json` files.
- Prefer `interface` over `type` for object shapes (unless union types are needed).
- Use `const` assertions and discriminated unions where appropriate.
- Avoid enums; use `as const` objects or union string literals instead.

---

## Naming Conventions

Consistent naming enables LLMs and developers to predict file locations and understand intent at a glance.

| Entity                | Convention                       | Example                       |
| --------------------- | -------------------------------- | ----------------------------- |
| Component file        | `kebab-case.tsx`                 | `flow-node-card.tsx`          |
| Component name        | `PascalCase`                     | `FlowNodeCard`                |
| Hook file             | `use-<name>.ts`                  | `use-flow-canvas.ts`          |
| Hook name             | `camelCase` with `use` prefix    | `useFlowCanvas`               |
| Store file            | `<domain>.store.ts`              | `flow.store.ts`               |
| Composite action file | `<verb>-<noun>.action.ts`        | `delete-node.action.ts`       |
| Service file          | `<name>.service.ts`              | `message-receiver.service.ts` |
| Type file             | `<domain>.types.ts`              | `flow.types.ts`               |
| Constant file         | `<domain>.constants.ts`          | `editor.constants.ts`         |
| Utility file          | `<domain>.utils.ts`              | `node.utils.ts`               |
| cva style file        | `<domain>.ts` (in `lib/styles/`) | `surfaces.ts`                 |
| Test file             | `<source-name>.test.ts(x)`       | `flow.store.test.ts`          |

### File Placement

- **Components**: `src/components/<component-name>/<component-name>.tsx` — co-locate hooks in a `hooks/` subdirectory.
- **Shared hooks**: `src/hooks/use-<name>.ts` — hooks not tied to a specific component.
- **Stores**: `src/stores/<domain>.store.ts` — one per domain.
- **Composite actions**: `src/stores/actions/<verb>-<noun>.action.ts` — cross-store logic.
- **Services**: `src/services/<name>.service.ts` — framework-agnostic classes.
- **Types**: `src/types/<domain>.types.ts` — shared TypeScript interfaces.
- **Utilities**: `src/lib/utils/<domain>.utils.ts` — pure helper functions.
- **Constants**: `src/lib/constants/<domain>.constants.ts` — static values.
- **Tests**: co-located next to source file with `.test.ts(x)` suffix.

---

## Cross-Cutting Concerns

| Concern                     | Documentation                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Accessibility (WCAG 2.2 AA) | [accessibility.md](./accessibility.md) — keyboard nav, ARIA, focus management, color contrast, screen reader       |
| Testing                     | [testing.md](./testing.md) — valtio stores, hooks, components, accessibility, E2E, coverage                        |
| Security                    | [security.md](./security.md) — input sanitization, CSP, iframe security, audit logging, secrets, error handling    |
| Architecture                | [architecture.md](./architecture.md) — packages, dependency graph, data flow, theming                              |
| Cross-Iframe                | [cross-iframe-architecture.md](./cross-iframe-architecture.md) — UML diagrams, message lifecycle, provider nesting |
