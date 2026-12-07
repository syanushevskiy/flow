import { useMemo } from "react";
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Panel } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Search } from "lucide-react";
import {
  nodeTypesWithFallback,
  edgeTypes,
  NodeActionContext,
  HandleOrientationContext,
  AppendixContext,
  NodeSearchDialog,
  CanvasNavigation,
  ViewOptionsMenu,
  canvasButtonVariants,
  cn,
  ParentFlowPill,
  ContextFocusPill,
  IrisOverlay,
  FlowRenderPrefsProvider,
  ProgressWaveProvider,
  useNodeSearchDialog,
} from "com.db.tws.xsight.flow.components";
import { useFlowCanvas } from "../hooks/use-flow-canvas";
import { useClearRfSelectionOnDeselect } from "../hooks/use-clear-rf-selection";
import { useLayoutControls } from "../hooks/use-layout-controls";
import { usePreventNodeCollision } from "../hooks/use-prevent-node-collision";
import { useAppendixToggle } from "../hooks/use-appendix-toggle";
import { useParentFlow } from "../hooks/use-parent-flow";
import { useContextFocus } from "../hooks/use-context-focus";
import { useFlowTransition } from "../hooks/use-flow-transition";
import { useProgressWave } from "../hooks/use-progress-wave";
import { PropertiesPopover } from "./properties-popover";

const shortcutKey = (): string =>
  typeof navigator !== "undefined" && /Mac/i.test(navigator.platform) ? "⌘ K" : "Ctrl K";

export function FlowCanvas() {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner />
    </ReactFlowProvider>
  );
}

function FlowCanvasInner() {
  const {
    nodes,
    edges,
    viewport,
    isEditMode,
    nodeActionCallbacks,
    onSelectionChange,
    onViewportChange,
    onNodesChange,
    onEdgesChange,
    onConnect,
  } = useFlowCanvas();
  useClearRfSelectionOnDeselect();
  const search = useNodeSearchDialog();
  const layout = useLayoutControls();
  const collision = usePreventNodeCollision();
  const appendix = useAppendixToggle();
  const parentFlow = useParentFlow();
  const contextFocus = useContextFocus();
  const transition = useFlowTransition();
  const progressWave = useProgressWave();

  // Stable context values — fresh object literals here would re-render
  // every node/edge on each canvas render (selection, drag, viewport),
  // defeating the node/edge `memo`s.
  const appendixCtxValue = useMemo(
    () => ({ enabledFor: appendix.enabledFor, onToggle: appendix.onToggleNode }),
    [appendix.enabledFor, appendix.onToggleNode],
  );
  // Too many nodes running to animate cheaply: the one fact about the wave
  // every edge needs. Carried in the prefs, so edges do not have to listen
  // to the wave itself — which changes on every tick of a live run.
  const animationPaused = progressWave.saturated;
  const renderPrefs = useMemo(
    () => ({ cometAnimation: layout.cometAnimation, waveSize: layout.waveSize, animationPaused }),
    [layout.cometAnimation, layout.waveSize, animationPaused],
  );

  return (
    <div
      className="flex-1 relative min-h-0"
      // Deterministic layout-settled signal for E2E: `"true"` while an
      // ELK pass is in flight, `"false"` once node positions are
      // committed. Position-sensitive specs gate on this instead of
      // guessing a settle delay — see e2e/steps/appendix-aware-layout.ts.
      data-layout-pending={layout.pending ? "true" : "false"}
    >
      <HandleOrientationContext.Provider value={layout.direction}>
        <AppendixContext.Provider value={appendixCtxValue}>
          <FlowRenderPrefsProvider prefs={renderPrefs}>
            <ProgressWaveProvider value={progressWave}>
              <NodeActionContext.Provider value={nodeActionCallbacks}>
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  defaultViewport={viewport}
                  nodeTypes={nodeTypesWithFallback}
                  edgeTypes={edgeTypes}
                  defaultEdgeOptions={{ type: "animated" }}
                  onSelectionChange={onSelectionChange}
                  onViewportChange={onViewportChange}
                  // Always wired so selection works in read mode too; the
                  // handlers themselves drop edit-only changes when not in
                  // edit mode (see use-flow-canvas).
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onConnect={isEditMode ? onConnect : undefined}
                  onNodeDragStart={isEditMode ? collision.onNodeDragStart : undefined}
                  onNodeDragStop={isEditMode ? collision.onNodeDragStop : undefined}
                  nodesDraggable={isEditMode}
                  nodesConnectable={isEditMode}
                  elementsSelectable
                  deleteKeyCode={isEditMode ? "Backspace" : null}
                  fitView
                  fitViewOptions={{ padding: 0.2 }}
                  minZoom={0.1}
                  // Only mount nodes/edges intersecting the viewport — steady-state
                  // DOM/paint cost scales with what's on screen, not total graph size.
                  // `updateNodeInternals` (use-layout-engine) re-measures handles when
                  // a node scrolls in, so off-screen-at-mount nodes stay correct.
                  onlyRenderVisibleElements
                >
                  {/* Bottom-left: zoom out · zoom level menu · zoom in · fit ·
                      minimap toggle, with the minimap (off by default)
                      opening above it. Settings live top-right, navigation
                      bottom-left — the right edge stays free for the View
                      menu that drops down it. */}
                  <CanvasNavigation
                    position="bottom-left"
                    showMinimap={layout.showMinimap}
                    onShowMinimapChange={layout.onShowMinimapChange}
                  />
                  {/* Top-right: Search nodes, then the View menu with every
                      layout / appearance / animation setting. While the menu
                      is open the panel rises above the Properties form
                      (`CANVAS_ANCHOR_Z_INDEX`), so the two never interleave.
                      The `!` is load-bearing: React Flow's stylesheet sets
                      the panel's z-index at equal specificity and loads after
                      Tailwind, so an unmarked z-* silently loses. */}
                  <Panel
                    position="top-right"
                    className="flex items-start gap-2 has-[[data-view-menu-open]]:z-20!"
                  >
                    <button
                      type="button"
                      onClick={() => search.onOpenChange(true)}
                      className={cn(canvasButtonVariants(), "text-muted-foreground")}
                      // The visible words, so the name matches what is read
                      // on screen (WCAG 2.5.3); the ⌘K hint is decorative.
                      aria-label="Search nodes"
                      aria-keyshortcuts="Meta+K Control+K"
                    >
                      <Search className="h-4 w-4" aria-hidden />
                      <span>Search nodes</span>
                      <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                        {shortcutKey()}
                      </kbd>
                    </button>
                    <ViewOptionsMenu
                      direction={layout.direction}
                      onDirectionChange={layout.onDirectionChange}
                      nodeSpacing={layout.nodeSpacing}
                      onNodeSpacingChange={layout.onNodeSpacingChange}
                      edgeRouting={layout.edgeRouting}
                      onEdgeRoutingChange={layout.onEdgeRoutingChange}
                      ringType={layout.ringType}
                      onRingTypeChange={layout.onRingTypeChange}
                      darkMode={layout.darkMode}
                      onDarkModeChange={layout.onDarkModeChange}
                      cometAnimation={layout.cometAnimation}
                      onCometAnimationChange={layout.onCometAnimationChange}
                      animationPaused={animationPaused}
                      waveSize={layout.waveSize}
                      onWaveSizeChange={layout.onWaveSizeChange}
                      disabled={layout.pending}
                    />
                  </Panel>
                  <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
                  {parentFlow.parent && (
                    <ParentFlowPill
                      position="top-left"
                      name={parentFlow.parent.name}
                      onBack={parentFlow.onBack}
                    />
                  )}
                  {contextFocus.focus && (
                    <ContextFocusPill
                      position="top-left"
                      // `!` for the same reason as the search panel below:
                      // React Flow's own `margin: 15px` panel rule would
                      // otherwise win and overlap the two pills.
                      className={parentFlow.parent ? "mt-14!" : undefined}
                      label={contextFocus.focus.label}
                      onBack={contextFocus.onBack}
                    />
                  )}
                  <NodeSearchDialog open={search.open} onOpenChange={search.onOpenChange} />
                  {/* The Properties form, anchored next to the selected
                      node/edge — editable in edit mode, read-only otherwise. */}
                  <PropertiesPopover />
                </ReactFlow>
              </NodeActionContext.Provider>
            </ProgressWaveProvider>
          </FlowRenderPrefsProvider>
        </AppendixContext.Provider>
      </HandleOrientationContext.Provider>
      <IrisOverlay phase={transition.phase} origin={transition.origin}>
        <span className="rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
          Loading flow…
        </span>
      </IrisOverlay>
    </div>
  );
}
