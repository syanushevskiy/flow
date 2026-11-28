# Accessibility Guidelines

## Compliance Target

This project targets **WCAG 2.2 Level AA** compliance. All components, pages, and interactive flows must meet this standard. Banking applications serve diverse users including those relying on assistive technologies — accessibility is a hard requirement, not a nice-to-have.

---

## Keyboard Navigation

### General Rules

- Every interactive element must be reachable via **Tab** / **Shift+Tab**.
- All actions achievable by mouse must be achievable by keyboard alone.
- Visible focus indicators are mandatory — never set `outline: none` without a replacement.

### Focus Indicator Standard

Use the shared focus ring utility:

```tsx
// packages/components/lib/styles/interactive.ts
export const focusRingVariants = cva(
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  {
    variants: {
      shape: {
        default: "focus-visible:rounded-md",
        full: "focus-visible:rounded-full",
      },
    },
    defaultVariants: { shape: "default" },
  },
);
```

**DO NOT** remove focus styles:

```tsx
// BAD
<button className="outline-none focus:outline-none">
// BAD
<button style={{ outline: "none" }}>

// GOOD — use theme-aware focus ring
<button className={cn(focusRingVariants(), "...")}>
```

### Keyboard Patterns by Component Type

| Component                | Keys                                                           | Behavior                             |
| ------------------------ | -------------------------------------------------------------- | ------------------------------------ |
| Button                   | `Enter`, `Space`                                               | Activate                             |
| Toolbar                  | `Arrow Left/Right`                                             | Move between items (roving tabindex) |
| Sidebar panels           | `Arrow Up/Down`                                                | Navigate between sections            |
| Dropdown menu            | `Arrow Up/Down`, `Enter`, `Escape`                             | Navigate items, select, close        |
| Flow canvas (React Flow) | `Tab` to focus nodes, `Arrow` keys to move, `Delete` to remove | Navigate and manipulate nodes        |
| Node selection           | `Space` to select, `Shift+Click` for multi-select              | Select and multi-select              |
| Tooltip                  | Appears on focus, dismissed on `Escape`                        | Informational overlay                |
| Tabs                     | `Arrow Left/Right`                                             | Switch between tabs                  |
| Input / Form fields      | `Tab` to focus, standard input keys                            | Enter data                           |

### Roving Tabindex (Toolbars)

Toolbars must implement roving tabindex — only one item in the group is in the tab order at a time:

```tsx
// GOOD — roving tabindex for toolbar buttons
export function useRovingTabindex(itemCount: number) {
  const [activeIndex, setActiveIndex] = useState(0);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
          e.preventDefault();
          setActiveIndex((prev) => (prev + 1) % itemCount);
          break;
        case "ArrowLeft":
        case "ArrowUp":
          e.preventDefault();
          setActiveIndex((prev) => (prev - 1 + itemCount) % itemCount);
          break;
        case "Home":
          e.preventDefault();
          setActiveIndex(0);
          break;
        case "End":
          e.preventDefault();
          setActiveIndex(itemCount - 1);
          break;
      }
    },
    [itemCount],
  );

  return { activeIndex, onKeyDown };
}
```

---

## Focus Management

### Focus Trapping

When a panel, popover, or dropdown opens, focus must be trapped inside until the user closes it. Use Radix UI primitives (via shadcn/ui) — they handle this automatically.

**Do NOT** build custom focus traps. shadcn/ui `DropdownMenu`, `Popover`, `Select`, and `Tooltip` all manage focus correctly.

### Focus Restoration

When a panel or dropdown closes, focus must return to the element that triggered it.

```tsx
// GOOD — shadcn/ui handles this automatically
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button>Open</Button> {/* focus returns here on close */}
  </DropdownMenuTrigger>
  <DropdownMenuContent>...</DropdownMenuContent>
</DropdownMenu>
```

### Skip Navigation

The main application must include a skip navigation link as the first focusable element:

```tsx
// apps/main — layout
<a
  href="#main-content"
  className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:shadow-md"
>
  Skip to main content
</a>
```

---

## ARIA Patterns

### Labeling

Every interactive element must have an accessible name. Prefer visible labels; use `aria-label` or `aria-labelledby` only when a visible label is not feasible.

```tsx
// GOOD — visible label
<Label htmlFor="node-name">Node name</Label>
<Input id="node-name" value={name} onChange={onChange} />

// GOOD — aria-label when no visible label (icon button)
<Button variant="ghost" size="icon" aria-label="Delete node">
  <Trash2 className="h-4 w-4" />
</Button>

// GOOD — aria-labelledby for complex groups
<div role="group" aria-labelledby="properties-heading">
  <h3 id="properties-heading">Node Properties</h3>
  ...
</div>

// BAD — no accessible name
<Button variant="ghost" size="icon">
  <Trash2 className="h-4 w-4" />
</Button>
// ❌ screen reader announces "button" with no context
```

### Live Regions

Use `aria-live` to announce dynamic content changes (status updates, node operations):

```tsx
// GOOD — announce node operations to screen readers
<div aria-live="polite" aria-atomic="true" className="sr-only">
  {statusMessage}
</div>;

// In hook:
export function useFlowAnnouncer() {
  const [statusMessage, setStatusMessage] = useState("");

  const announce = useCallback((message: string) => {
    setStatusMessage("");
    // Force re-announcement by clearing then setting
    requestAnimationFrame(() => setStatusMessage(message));
  }, []);

  return { statusMessage, announce };
}

// Usage in action:
announce("Node deleted");
announce("3 nodes selected");
announce("Undo: node restored");
```

### Roles for Custom Components

| Component      | Role                        | Additional ARIA                   |
| -------------- | --------------------------- | --------------------------------- |
| Toolbar        | `role="toolbar"`            | `aria-orientation`, `aria-label`  |
| Sidebar panel  | `role="region"`             | `aria-label="Node properties"`    |
| Node in canvas | `role="treeitem"` or custom | `aria-selected`, `aria-label`     |
| Status bar     | `role="status"`             | `aria-live="polite"`              |
| Error message  | `role="alert"`              | `aria-live="assertive"`           |
| Tab panels     | `role="tabpanel"`           | `aria-labelledby` pointing to tab |

---

## Color and Contrast

### Minimum Contrast Ratios (WCAG 2.2 AA)

| Element                              | Ratio     | Notes                                      |
| ------------------------------------ | --------- | ------------------------------------------ |
| Normal text (< 18px)                 | **4.5:1** | Applies to all body text, labels, inputs   |
| Large text (>= 18px bold or >= 24px) | **3:1**   | Headings, large labels                     |
| UI components and graphical objects  | **3:1**   | Borders, icons, focus rings, node outlines |

### Rules

- **Always use theme tokens** (`text-foreground`, `text-muted-foreground`, `bg-background`, etc.) — the theme is designed to meet contrast ratios in both light and dark modes.
- **Never use color as the only indicator.** Status indicators must include an icon or text label alongside color:

```tsx
// BAD — color only
<div className={cn("h-2 w-2 rounded-full", status === "error" ? "bg-red-500" : "bg-green-500")} />

// GOOD — color + icon + text
<div className="flex items-center gap-1.5">
  {status === "error" ? (
    <AlertCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
  ) : (
    <CheckCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
  )}
  <span className={statusVariants({ status })}>{statusLabel}</span>
</div>
```

- **Node types on the canvas** must be distinguishable by shape or icon, not color alone.
- Custom themes must be validated against contrast ratios before release.

---

## Motion and Animation

### `prefers-reduced-motion` Support

All animations and transitions must respect the user's OS-level motion preference:

```tsx
// In tailwind.config.ts — already available via Tailwind:
// motion-safe:* and motion-reduce:* variants

// GOOD — animation only when safe
<div className="motion-safe:animate-spin" />
<div className="motion-safe:transition-transform motion-safe:duration-200" />

// GOOD — disable transition for users who prefer reduced motion
<div className="transition-all duration-200 motion-reduce:transition-none" />
```

- **Do NOT** use auto-playing animations that cannot be paused.
- Avoid animations that flash more than 3 times per second.

The `motion-safe:` / `motion-reduce:` variants only reach CSS. An animation
driven from JavaScript has to ask for itself: use `usePrefersReducedMotion()`
(`packages/components/src/hooks`), which also follows the OS setting when it
changes while the page is open. The canvas's progress wave does this through
`useWaveEnabled()` — under reduced motion it is not rendered at all, and the
status stays readable from the ring colour and the status tag. The marching
dashes on edges are CSS and carry `motion-reduce:animate-none`, so they hold
still too. Everything that moves on its own on the canvas can also be paused
at any time with the wave-animation toggle in the canvas toolbar.

**Sliders.** A Radix slider puts `role="slider"` on its _thumb_, so that is
where the accessible name and value text must go — a label on the root is
never announced. Our `Slider` forwards `aria-label`, `aria-labelledby` and
`aria-valuetext` to the thumb; give every slider a name, and a value text
whenever the raw number is not what a person would say ("120%", not "1.2").

---

## Screen Reader Support

### Hiding Decorative Content

Elements that are purely decorative (icons next to visible labels, dividers) must be hidden from screen readers:

```tsx
// GOOD — decorative icon hidden
<Button>
  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
  Delete
</Button>

// GOOD — informational icon with label
<Button aria-label="Delete node">
  <Trash2 className="h-4 w-4" />  {/* accessible name from aria-label */}
</Button>
```

### Visually Hidden Content

Use `sr-only` (Tailwind) for content that should be read by screen readers but not visible:

```tsx
// GOOD — hidden heading for screen reader landmark navigation
<h2 className="sr-only">Editor toolbar</h2>

// GOOD — additional context for screen readers
<Button>
  Save
  <span className="sr-only"> — saves current flow to draft</span>
</Button>
```

---

## React Flow Canvas Accessibility

The flow canvas has specific accessibility requirements:

- Nodes must be focusable and include `aria-label` describing their type and label.
- Edge connections must be announced to screen readers when created or removed.
- Provide a keyboard-driven alternative for node connection (not just drag-and-drop).
- The canvas must have `role="application"` with `aria-label="Flow canvas"` and `aria-roledescription="flow editor"`.
- Zoom level changes must be announced via a live region.
- Node position changes via keyboard (arrow keys) should announce the new position.

```tsx
// GOOD — accessible custom node
export function AccessibleFlowNode({ data, selected }: NodeProps<FlowNodeData>) {
  return (
    <div
      role="treeitem"
      aria-selected={selected}
      aria-label={`${data.type} node: ${data.label}`}
      tabIndex={0}
      className={cn(
        surfaceVariants({ elevation: "low", padding: "sm" }),
        selected && "ring-2 ring-primary",
        focusRingVariants(),
      )}
    >
      <span className="text-sm font-medium">{data.label}</span>
    </div>
  );
}
```

---

## Form Accessibility

All form inputs in the editor (node property panels, configuration) must follow these rules:

```tsx
// GOOD — complete accessible form field
<div className="flex flex-col gap-1.5">
  <Label htmlFor="node-label">
    Node label <span className="text-destructive">*</span>
  </Label>
  <Input
    id="node-label"
    value={label}
    onChange={(e) => setLabel(e.target.value)}
    aria-required="true"
    aria-invalid={!!error}
    aria-describedby={error ? "node-label-error" : undefined}
  />
  {error && (
    <p id="node-label-error" role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )}
</div>

// BAD — inaccessible form field
<div>
  <span>Node label</span>
  <input value={label} onChange={(e) => setLabel(e.target.value)} />
  {error && <span style={{ color: "red" }}>{error}</span>}
  {/* ❌ no htmlFor/id, no aria-invalid, no aria-describedby, no role="alert", hardcoded color */}
</div>
```

---

## Heading Hierarchy

Maintain a logical heading structure. Never skip heading levels:

```
h1 — Page title (one per page, in apps/main layout)
  h2 — Major sections (sidebar title, canvas section, toolbar group)
    h3 — Sub-sections (panel titles, node property groups)
      h4 — Detail headings (individual settings, nested forms)
```

Use `sr-only` headings where a visible heading would be unnecessary but screen readers benefit from the landmark:

```tsx
<h2 className="sr-only">Node properties panel</h2>
```

---

## Accessibility Testing Checklist

Every component and feature must pass:

- [ ] **Keyboard only** — navigate and interact without a mouse
- [ ] **Zoom 200%** — content remains usable at 200% browser zoom
- [ ] **Color contrast** — meets 4.5:1 for text, 3:1 for UI components
- [ ] **No color-only indicators** — information is conveyed by more than color
- [ ] **Focus visible** — focus ring is clearly visible on all interactive elements
- [ ] **Reduced motion** — animations respect `prefers-reduced-motion`
- [ ] **axe-core** — zero violations from automated accessibility audit (see [Testing](./testing.md))
