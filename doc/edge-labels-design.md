# Edge Labels — Design

> Status: **Approved design, not yet implemented.** Author: Team Tiger (multi-perspective design). Date: 2026-06-02.
>
> Feature: give edges an optional **text label** that (a) renders on the edge matching the editor's visual design, and (b) is shown and editable in the right-hand **Properties** panel when the edge is selected — mirroring how selected nodes already work.

---

## 1. Goal & user value

Today a flow diagram says _what_ the nodes are but not _what the connections mean_. Selecting an edge shows nothing in the Properties panel — edges are second-class. This feature lets a user name a connection ("Approved", "On failure", "Retry") and edit it in the same panel they already use for nodes, turning the canvas into a self-documenting diagram with almost no new mental model.

**MVP story:** Dana clicks the connector between "Manager Review" and "Finance" — the Properties panel lights up just like it does for a node. In edit mode she types "Approved" into the **Label** field and hits Save. A small "Approved" chip now sits on that connector in the editor's quiet style, and it survives a reload from the host. An unlabeled edge shows nothing on the canvas; its panel shows an empty Label field.

---

## 2. Locked product decisions

| Decision                       | Choice                                                                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Label visibility on canvas** | Show a chip **only when the edge has label text.** Unlabeled edges render nothing; the empty-state lives only in the panel. Keeps busy graphs clean. |
| **Editing affordance**         | **Properties panel only** for v1. Inline double-click-on-edge editing is a deferred fast-follow.                                                     |
| **v1 scope**                   | **The single `label` field only.** Arbitrary `edge.data` fields in the panel are deferred.                                                           |
| **Mode behaviour**             | Label is **read-only in read mode, editable + Save in edit mode** — identical to node fields.                                                        |

---

## 3. Resolved design decisions

Where Team Tiger split, and the call (with the reasoning that settled it).

### 3.1 Label storage — top-level `FlowEdge.label?: string`, **no `data` mirror**

- **Split:** Alexei wanted top-level **plus** a mirror into `data.label` (like the node `title`↔`data.title` pattern); Dmitri/Vlad wanted top-level only; Ren wanted `data.label` only.
- **Resolution:** A single top-level `label?: string`, **not** mirrored into `data`.
- **Why:** React Flow passes the native `label` field to edge components as part of `EdgeProps`, so the renderer can read it directly once the editor maps `FlowEdge.label → ReactFlow Edge.label` at the boundary. That removes the only reason to mirror into `data`, so we avoid replicating the node `title`↔`data.title` dual-write — a known-fragile invariant guarded "only by a comment" (`packages/editor/src/stores/flow.store.ts:215-232`). Discard still restores the label for free because the pristine snapshot clones the whole edge, and the field stays typed and Zod-validated rather than buried in a `Record<string, unknown>`.

```ts
// packages/api/src/flow-node.types.ts (FlowEdge, currently :54-60)
export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
  label?: string; // NEW — optional, back-compatible; text rendered on the edge
  data?: Record<string, unknown>;
}
```

### 3.2 Rendering — one shared `<EdgeLabel>` via `EdgeLabelRenderer`

- **Direction was unanimous;** the detail matters.
- **Resolution:** A single `EdgeLabel` component using React Flow's `EdgeLabelRenderer` (an HTML overlay, so the label is crisp, Tailwind-styleable, screen-reader-visible, and queryable by `getByText`). It is mounted at the render convergence points:
  - `packages/components/src/components/edges/animated-edge.tsx` (a `BaseEdge` edge),
  - `packages/components/src/components/edges/failed-edge.tsx` (also a `BaseEdge` edge — **not** the factory, as the design first assumed), and
  - `packages/components/src/components/edges/create-status-edge.tsx` (the factory behind `running`/`success`).
    Mounting at the factory means both status edge types inherit the label from one edit; a future edge type that uses either `BaseEdge` or the factory inherits it for free.
- **Positioning:** at the **routed-path midpoint** via a single tested helper `midpointOfPath(d)` placed next to `packages/components/src/components/edges/use-elk-routed-path.ts`. Do **not** use React Flow's straight-line `labelX/labelY` — edges follow ELK routing, so the straight midpoint drifts off bent/orthogonal paths. This is the most rot-prone bit, so it lives in one tested function with a comment, never inline in two components.
- **Do not** refactor `createStatusEdge` onto `BaseEdge` just to get the native label — that risks the running-flow visuals for no user-visible gain.

### 3.3 Design match & the comet (visual collision)

- The label is a **centered pill with the canvas surface background** behind it, so the connector line and the animated dash do not strike through the text. Typography is **smaller and lighter than node titles** — reuse the muted/secondary token already used for node Subtitle/Description (`text-xs text-muted-foreground`, ref `packages/components/src/components/flow-nodes/node-header.tsx:88-135`) so it inherits the product's look.
- On animated/running edges the comet (`EdgeWave`) travels along the same path centroid the label wants. The pill's solid background **masks the comet** as it passes; the label is **zoom-gated** (hidden below a zoom threshold, reusing the gating pattern `cometAnimation` already applies in `animated-edge.tsx`) and **truncates** long text with an ellipsis (full text in the panel). This closes Ren's collision/perf concern and Morgan's "must read cleanly on running edges."

### 3.4 Properties form — small parallel `useEdgePropertiesForm`, shared render layer

- **Split:** Vlad/Dmitri/Alexei wanted a small parallel edge hook; Katya wanted to generalize `usePropertiesForm` behind an injected `PropertySource`.
- **Resolution:** A small parallel `useEdgePropertiesForm` that **reuses** the shared `PropertyRow` / `PropertiesForm` render layer (and a `dataEntries()` helper extracted from the existing `buildEntries`). The node hook (`packages/editor/src/hooks/use-properties-form.ts`) is tightly coupled to `FixedLayoutNode` and its `top:title|subTitle|description` + `data:*` `EntrySource` string-prefix machinery (note the `.slice(4)` prefix-stripping at `:184`). Threading `if (kind === 'edge')` through `buildEntries`/`handleSave` would multiply that string-magic and force every reader to track which branch they're in.
- **Why not Katya's source-seam:** it's the right move only if a _third_ editable entity appears. YAGNI for two. Recorded as the future extension point.
- For v1 the edge form is a single **Label** row (plus the shared `dataEntries()` path wired but unused, ready for the deferred edge-data scope).

### 3.5 Selection — `selectedEdgeId` in `selection.store`, exclusivity in setters

- **Split:** Vlad wanted a discriminated union `Selection = {kind:'node'|'edge'; id} | null`; Katya/Dmitri wanted two nullable ids.
- **Resolution:** Add `selectedEdgeId` alongside `selectedNodeId` in `packages/editor/src/stores/selection.store.ts`, with **mutual exclusivity enforced inside the `selectNode` / `selectEdge` setters** (selecting one clears the other). Lowest blast radius; the sidebar stays a dumb read. Vlad's discriminated union is cleaner (illegal "both selected" state unrepresentable) and is recorded as a future refactor.
- **Ren's landmine (two selection systems):** there is both `flow.store.selectedNodeIds[]` (canvas multi-select) and `selection.store.selectedNodeId` (single, drives the panel). The **panel reads `selection.store` as the single source of truth**; `flow.store.selectedNodeIds[]` stays canvas-only. `onSelectionChange` (`packages/editor/src/hooks/use-flow-canvas.ts:29-40`) currently ignores its `edges` argument — it must set exactly one of node/edge.

### 3.6 Host events — add `EDGE_UPDATED`, defer `EDGE_SELECTED`

- **Split:** Alexei wanted both `EDGE_SELECTED` + `EDGE_UPDATED` for symmetry; Ren argued YAGNI (no known host consumer).
- **Resolution:** Add **`EDGE_UPDATED`** (mirrors `NODE_UPDATED` — the existing per-field Save already emits the granular node event, so the edge Save should too). **Defer `EDGE_SELECTED`** until a host actually needs edge-selection telemetry. The label also reaches the host through the existing `FLOW_DATA_SAVED { data }` on full save.

```ts
// packages/api/src/events.ts — add to the union, the payload map, and:
export interface EdgeUpdatedPayload {
  edgeId: string;
  edge: FlowEdge;
}
```

> Contract guard: `EDGE_UPDATED` must carry the **api `FlowEdge`**, never an `@xyflow/react` `Edge`. Keep the React Flow ↔ api mapping inside `editor`; nothing from `@xyflow/react` crosses the iframe boundary.

---

## 4. Design by layer & change surface

| Layer / package                | Files                                                                                                                                                               | Change                                                                                                                                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Contract** (`api`)           | `src/flow-node.types.ts:54-60` · `src/events.ts`                                                                                                                    | Add `FlowEdge.label?: string`; add `EdgeUpdatedPayload` + `EDGE_UPDATED` to the event union and payload map.                                                                                                |
| **Validation** (`flow-schema`) | `src/flow-document.schema.ts:35-41`                                                                                                                                 | Add `label: z.string().optional()` to `flowEdgeSchema`.                                                                                                                                                     |
| **Core** (`core`)              | —                                                                                                                                                                   | **No change** (edges are explicit, not derived — `derive-flow-state.ts:12-16`). Correct outcome.                                                                                                            |
| **Render** (`components`)      | `src/components/edges/edge-label.tsx` (NEW) · `animated-edge.tsx` · `create-status-edge.tsx` · `midpointOfPath` helper near `use-elk-routed-path.ts`                | New shared `<EdgeLabel>`; mount in the two render paths; routed-path midpoint helper; muted pill styling + zoom-gate + truncation.                                                                          |
| **Render mapping** (`editor`)  | wherever `FlowEdge` → React Flow `Edge` is built                                                                                                                    | Map `FlowEdge.label → Edge.label`.                                                                                                                                                                          |
| **Selection** (`editor`)       | `stores/selection.store.ts` · `hooks/use-flow-canvas.ts:29-40` · `hooks/use-editor-sidebar.ts`                                                                      | Add `selectedEdgeId` + `selectEdge` (+ exclusivity); handle the `edges` arg in `onSelectionChange`; resolve `selectedEdge`.                                                                                 |
| **Panel** (`editor`)           | `components/editor-sidebar.tsx:12-43` · `hooks/use-edge-properties-form.ts` (NEW) · reuse `components/properties-form.tsx` (`PropertyRow`) · `stores/flow.store.ts` | Branch node-form vs edge-form on selection kind; new edge hook; new `updateEdgeLabel` write chokepoint whose Save emits `EDGE_UPDATED`. Reword the empty-panel copy from "Select a node…" to include edges. |
| **Docs**                       | `doc/guidelines.md`                                                                                                                                                 | Add the "adding an editable edge field" recipe (below).                                                                                                                                                     |

### Data flow (one direction each way)

```
Edit:   panel Label input → updateEdgeLabel(edgeId, label) [single chokepoint]
          → flowState.edges updated → <EdgeLabel> re-renders on canvas
          → Save → sendEvent(EDGE_UPDATED {edgeId, edge}) → host
Load:   host FlowData.edges[].label → flow.store → FlowEdge.label
          → mapped to ReactFlow Edge.label → EdgeProps → <EdgeLabel>
```

---

## 5. Test plan

Mirrors existing patterns; gate on observable state (no `waitForTimeout`).

- **Unit — render** (`packages/components/src/components/edges/__tests__/edges.test.tsx`): each edge type shows its label; empty/undefined → no `<text>`/chip; long label coexists with `<path>`; the label is reachable by `getByText`/`getByLabelText` (accessible name — load-bearing for non-technical QA); label + comet co-render on a running edge.
- **Unit — form/store** (new `edge-properties-form.test.tsx`, cloning `properties-form.test.tsx`): edge selected → Label field with current value; edit updates `flowState.edges`; Save emits `EDGE_UPDATED {edgeId, edge}`; display mode → no Save, input disabled; no emit when the edge id doesn't match.
- **Selection** (`selection.store.test.ts` + new `editor-sidebar.test.tsx`): selecting an edge clears node selection and vice versa; `resetSelection` clears both; node↔edge swaps the rendered form; never both; deselect → placeholder.
- **E2E / Gherkin** (new `e2e/features/edge-editing.feature`, `@edge-label`): select edge → see Label; edit + Save → canvas shows new label, old gone; **Discard reverts**; saved label → host receives `FLOW_DATA_SAVED`; **label survives a layout-direction toggle** (`@layout`, gate on `data-layout-pending="false"` — the ELK worker re-route is where a label can vanish). New step needed: _I select the edge labelled {string}_ (needs a stable accessible name on the edge, not coordinates).
- **First test to write:** the end-to-end "edit + Save → label visible on canvas, old label gone" — it fails loudly if any of the three new pieces (edge selection, edge form, rendered label) is wrong.

**Accessibility / non-technical-QA enablement:** the label must be **real, queryable text with a stable accessible name** (`aria-label` on the edge label element). If it were a background image or raw unlabeled SVG, every plain-language scenario breaks. The panel field must be labelled exactly **"Label"** (`getByLabelText("Label")`).

---

## 6. `doc/guidelines.md` addition (to land with the feature)

> **Adding an editable edge field.** Edge properties reuse the node `PropertiesForm`/`PropertyRow`/`PropertyEntry` pipeline via `useEdgePropertiesForm` — never fork the row renderer. To surface a new edge field, add one `PropertyEntry` in the edge form (a first-class field like `label`, or rely on the shared `dataEntries()` loop for anything under `edge.data`) and round-trip it through a single write function in `flow.store.ts`, emitting `EDGE_UPDATED`. To render a value _on the edge_, use `<EdgeLabel>` (`edges/edge-label.tsx`); it is mounted in the two edge render paths (`AnimatedEdge` + the `createStatusEdge` factory), so all edge types inherit it — never paste rendering into a leaf edge component. Selection is mutually exclusive via the `selectNode`/`selectEdge` setters in `selection.store.ts`; the sidebar only reads.

---

## 7. Deferred (clean fast-follows — identical storage, no rework)

- **`EDGE_SELECTED` event** — add when a host needs edge-selection telemetry.
- **Inline double-click-on-edge editing** — canvas parity with node renaming; needs a stable hit-target on the thin line and interaction with the comet.
- **Arbitrary `edge.data` fields in the panel** — wire the already-extracted `dataEntries()` path into the edge form.
- **Per-state label tint, label placement options, multi-select bulk labelling** — polish.
- **Selection as a discriminated union** — cleaner `{kind, id}` model; refactor when convenient.

---

## 8. Risks to watch

1. **Dual selection systems** (`flow.store.selectedNodeIds[]` vs `selection.store.selectedNodeId`) — enforce node/edge exclusivity in the setters; panel reads `selection.store` only. (Ren's #1 risk.)
2. **Label position on ELK re-layout** — the worker recomputes routing; the `@layout` E2E guards that the label survives a direction toggle.
3. **Label vs comet/dash on busy graphs** — surface-background pill + zoom-gate; exercise against the 1000-node stress example before calling it done.
4. **Long / multiline / i18n text** — SVG/HTML overflow; truncate on canvas, full text in panel + tooltip.
5. **Accessibility** — the label and the panel field must expose accessible names (axe + role/label queries).
