// Utilities
export { cn } from "./lib/cn";

// Style variants
export { sectionVariants, stackVariants } from "./lib/styles/layout";
export { headingVariants, textVariants } from "./lib/styles/typography";
export { surfaceVariants, statusVariants } from "./lib/styles/surfaces";
export { focusRingVariants, disabledVariants } from "./lib/styles/interactive";
export {
  addPartVariants,
  conditionControlVariants,
  conditionPreviewVariants,
  conditionTokenVariants,
  joinerVariants,
  nestedGroupVariants,
  parenVariants,
  ruleChipVariants,
  valueKindToggleVariants,
} from "./lib/styles/condition-builder";
export {
  canvasMinimapVariants,
  canvasNavButtonVariants,
  canvasNavDividerVariants,
  canvasNavigationVariants,
} from "./lib/styles/canvas-navigation";
export {
  canvasButtonVariants,
  segmentedVariants,
  segmentVariants,
  switchThumbVariants,
  switchTrackVariants,
  viewMenuHeadingVariants,
  viewMenuPanelVariants,
  viewOptionNoteVariants,
  viewOptionRowVariants,
} from "./lib/styles/view-options";

// Components
export { ThemeProvider, useTheme } from "./components/theme-provider";
export { Button, buttonVariants, type ButtonProps } from "./components/button";
export { Input, type InputProps } from "./components/input";
export { Label } from "./components/label";
export { Separator } from "./components/separator";
export { Slider } from "./components/slider";
export { ZoomSlider } from "./components/zoom-slider";
export { CanvasNavigation, type CanvasNavigationProps } from "./components/canvas-navigation";
export {
  NAVIGATION_SHORTCUTS,
  navigationActionFor,
  type NavigationAction,
} from "./components/canvas-navigation/navigation-shortcuts";
export {
  ViewOptionsMenu,
  MAX_NODE_SPACING,
  NODE_SPACING_STEP,
  type ViewOptionsMenuProps,
} from "./components/view-options-menu";
export {
  SegmentedChoice,
  type SegmentedChoiceProps,
  type SegmentedOption,
} from "./components/layout-controls/segmented-choice";
export { ParentFlowPill, type ParentFlowPillProps } from "./components/parent-flow-pill";
export { ContextFocusPill, type ContextFocusPillProps } from "./components/context-focus-pill";
export { IrisOverlay, type IrisOverlayProps, type IrisPhase } from "./components/iris-overlay";
export {
  FlowRenderPrefsContext,
  FlowRenderPrefsProvider,
  useFlowRenderPrefs,
  type FlowRenderPrefs,
  type FlowRenderPrefsProviderProps,
} from "./components/flow-render-prefs-context";
export {
  ProgressWaveContext,
  ProgressWaveProvider,
  useProgressWaveContext,
  type ProgressWaveProviderProps,
} from "./components/progress-wave-context";
export {
  DirectionToggle,
  type DirectionToggleProps,
} from "./components/layout-controls/direction-toggle";
export {
  NodeSpacingSlider,
  type NodeSpacingSliderProps,
} from "./components/layout-controls/node-spacing-slider";
export {
  EdgeRoutingPicker,
  type EdgeRoutingPickerProps,
} from "./components/layout-controls/edge-routing-picker";
export {
  RingTypePicker,
  type RingTypePickerProps,
} from "./components/layout-controls/ring-type-picker";
export {
  DarkModeToggle,
  type DarkModeToggleProps,
} from "./components/layout-controls/dark-mode-toggle";
export {
  CometAnimationToggle,
  animationHoldNote,
  type CometAnimationToggleProps,
} from "./components/layout-controls/comet-animation-toggle";
export {
  WaveSizeSlider,
  type WaveSizeSliderProps,
} from "./components/layout-controls/wave-size-slider";
export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "./components/dialog";
export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from "./components/sheet";
export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
} from "./components/command";
export {
  NodeSearch,
  NodeSearchDialog,
  useNodeSearchDialog,
  type NodeSearchProps,
  type NodeSearchDialogProps,
} from "./components/node-search";
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "./components/tooltip";
export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
} from "./components/dropdown-menu";

// Flow node primitives & building blocks (React Flow)
export {
  NodePrimitive,
  baseNodeVariants,
  NodeFold,
  NodeHeader,
  NodeStatusTag,
  statusTagVariants,
  NodeActions,
  StatusRing,
  RING_GAP,
} from "./components/flow-nodes";
export type {
  NodePrimitiveProps,
  NodeFoldProps,
  NodeHeaderProps,
  NodeStatusTagProps,
  NodeActionsProps,
  StatusRingProps,
} from "./components/flow-nodes";

// Flow node composed types (React Flow)
export {
  BaseNode,
  InitiationNode,
  EndingNode,
  RegularNode,
  RunningNode,
  FailedNode,
  SuccessNode,
  NodeActionContext,
  useNodeActions,
  HandleOrientationContext,
  useHandleOrientation,
  AppendixContext,
  useAppendix,
  resolveAppendixPosition,
  APPENDIX_POSITION_FOR_ORIENTATION,
  NodeAppendix,
  NodeAppendixList,
  NodeAppendixToggle,
  tokenizeSql,
  SQL_TOKEN_CLASSES,
  appendixEntriesFromForm,
  estimateAppendixHeight,
  estimateAppendixWidth,
  computeAppendixHeights,
  computeAppendixBounds,
  APPENDIX_MAX_WIDTH_MULTIPLIER,
  resolveNodeRing,
  resolveNodeRingType,
  resolveNodeHandleOffset,
  getNodeRingGeometry,
  computeRingBounds,
  ringWaveLengths,
  bodyTransitLength,
  createFlowNode,
  toNodeRenderData,
  nodeTypes,
  nodeTypesWithFallback,
  NODE_TYPE_NAMES,
} from "./components/flow-nodes";
export type {
  BaseNodeProps,
  RingStatus,
  RingType,
  NodeBorder,
  NodeActionCallbacks,
  FlowNodeConfig,
  HandleOrientation,
  AppendixContextValue,
  AppendixPosition,
  NodeAppendixProps,
  NodeAppendixListProps,
  NodeAppendixToggleProps,
  AppendixEntry,
  NodeRenderData,
  AppendixBoundsArgs,
  AppendixBounds,
  RingBoundsArgs,
  RingBounds,
  NodeRing,
  RingExecution,
  NodeRingGeometry,
  ResolveNodeRingArgs,
  SqlToken,
  SqlTokenKind,
} from "./components/flow-nodes";

// Edge types (React Flow)
export {
  AnimatedEdge,
  SuccessEdge,
  RunningEdge,
  FailedEdge,
  EdgeWave,
  EdgeToolbar,
  edgeAnchorPoint,
  edgeTypes,
  routedLength,
  type EdgeWaveProps,
  type EdgeToolbarProps,
  type FlowPoint,
} from "./components/edges";

// Canvas-anchored panels (a form/card floating next to a node or edge)
export { AnchoredPanel, type AnchoredPanelProps } from "./components/anchored-panel";
export {
  CanvasAnchor,
  CANVAS_ANCHOR_Z_INDEX,
  canvasAnchorTransform,
  type CanvasAnchorProps,
  type CanvasAnchorTarget,
} from "./components/canvas-anchor";
export {
  usePanelDragResize,
  canvasBoundary,
  PANEL_BOUNDARY_MARGIN,
  PANEL_MIN_SIZE,
  PANEL_MAX_SIZE,
  PANEL_EXPANDED_SIZE,
  PANEL_KEYBOARD_STEP,
  PANEL_KEYBOARD_STEP_LARGE,
  type PanelSize,
  type PanelOffset,
  type UsePanelDragResizeOptions,
} from "./hooks/use-panel-drag-resize";
export {
  chooseAnchorPlacement,
  fitRectInside,
  type ScreenRect,
  type BoundaryRect,
  type AnchorRect,
  type ContainerSize,
  type AnchorSide,
  type AnchorAlign,
  type AnchorPlacement,
  type ChooseAnchorPlacementOptions,
} from "./lib/anchor-placement";

// Progress wave (the swell that travels rings and edges)
export {
  WaveStreak,
  useCanvasAnimated,
  useWaveEnabled,
  MAX_TRACK_CLIP_SHARE,
  type WaveStreakProps,
  type TrackEnds,
} from "./components/wave";
