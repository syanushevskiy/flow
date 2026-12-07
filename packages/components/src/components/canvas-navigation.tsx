import type { ReactNode } from "react";
import { ChevronDown, Map as MapIcon, Maximize, Minus, Plus } from "lucide-react";
import { MiniMap, Panel } from "@xyflow/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { useCanvasNavigation } from "./canvas-navigation/hooks/use-canvas-navigation";
import { NAVIGATION_SHORTCUTS } from "./canvas-navigation/navigation-shortcuts";
import { cn } from "../lib/cn";
import {
  canvasMinimapVariants,
  canvasNavButtonVariants,
  canvasNavDividerVariants,
  canvasNavigationVariants,
} from "../lib/styles/canvas-navigation";

export interface CanvasNavigationProps {
  /** Corner it sits in; the minimap opens above it. Default `"bottom-left"`. */
  position?: "bottom-left" | "bottom-right";
  /** Whether the minimap is shown. */
  showMinimap?: boolean;
  /** Called with the new state when the map toggle (or `M`) is pressed. Omitted: no minimap. */
  onShowMinimapChange?: (showMinimap: boolean) => void;
  /** Listen for the keyboard shortcuts. Default `true`. */
  shortcuts?: boolean;
  className?: string;
}

/**
 * Bottom offset of the minimap, in px: React Flow's 15px panel margin,
 * the 40px bar, and an 8px gap — so it opens just above the bar.
 */
const MINIMAP_BOTTOM = 15 + 40 + 8;

function BarButton({
  label,
  tooltip,
  onClick,
  pressed,
  shape = "icon",
  children,
}: {
  label: string;
  tooltip: string;
  onClick: () => void;
  pressed?: boolean;
  shape?: "icon" | "labelled";
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={pressed}
          onClick={onClick}
          className={canvasNavButtonVariants({ shape, pressed: pressed ?? false })}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The canvas's navigation bar — one compact group in a bottom corner, the
 * way modern canvases (Miro, tldraw, ComfyUI) do it, instead of a wide
 * slider bar across the middle where the Properties form keeps landing:
 *
 * `[−] [103% ▾] [+] │ [⛶ Fit] │ [▦]`
 *
 * - **103% ▾** opens a menu: zoom in / out, zoom to 100%, zoom to fit,
 *   zoom to selection, show / hide the minimap — each with its shortcut
 *   (`+` `−` `⇧0` `⇧1` `⇧2` `M`).
 * - **▦** toggles the minimap, which opens right above the bar. It is
 *   off unless asked for: always on, it covers nodes in its corner.
 *
 * Renders React Flow panels — must be inside `<ReactFlow>`. Logic lives in
 * `useCanvasNavigation`.
 */
export function CanvasNavigation({
  position = "bottom-left",
  showMinimap = false,
  onShowMinimapChange,
  shortcuts = true,
  className,
}: CanvasNavigationProps) {
  const toggleMinimap = onShowMinimapChange ? () => onShowMinimapChange(!showMinimap) : undefined;
  const nav = useCanvasNavigation({ onToggleMinimap: toggleMinimap, shortcuts });

  return (
    <>
      <Panel position={position}>
        <TooltipProvider>
          <div
            role="group"
            aria-label="Canvas navigation"
            className={cn(canvasNavigationVariants(), className)}
          >
            <BarButton
              label="Zoom out"
              tooltip={`Zoom out (${NAVIGATION_SHORTCUTS.zoomOut})`}
              onClick={nav.zoomOut}
            >
              <Minus className="h-4 w-4" aria-hidden />
            </BarButton>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className={canvasNavButtonVariants({ shape: "level" })}>
                  {/* Read as "Zoom 103%": the visible text stays in the name. */}
                  <span className="sr-only">Zoom </span>
                  {nav.zoomPercent}%
                  <ChevronDown className="h-3 w-3 text-muted-foreground" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align={position === "bottom-left" ? "start" : "end"}
                className="min-w-[13rem]"
              >
                <DropdownMenuItem onSelect={nav.zoomIn}>
                  Zoom in
                  <DropdownMenuShortcut>{NAVIGATION_SHORTCUTS.zoomIn}</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={nav.zoomOut}>
                  Zoom out
                  <DropdownMenuShortcut>{NAVIGATION_SHORTCUTS.zoomOut}</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={nav.zoomToActualSize}>
                  Zoom to 100%
                  <DropdownMenuShortcut>
                    {NAVIGATION_SHORTCUTS.zoomToActualSize}
                  </DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={nav.zoomToFit}>
                  Zoom to fit
                  <DropdownMenuShortcut>{NAVIGATION_SHORTCUTS.zoomToFit}</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={!nav.zoomToSelection}
                  onSelect={() => nav.zoomToSelection?.()}
                >
                  Zoom to selection
                  <DropdownMenuShortcut>
                    {NAVIGATION_SHORTCUTS.zoomToSelection}
                  </DropdownMenuShortcut>
                </DropdownMenuItem>
                {toggleMinimap && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={toggleMinimap}>
                      {showMinimap ? "Hide minimap" : "Show minimap"}
                      <DropdownMenuShortcut>
                        {NAVIGATION_SHORTCUTS.toggleMinimap}
                      </DropdownMenuShortcut>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <BarButton
              label="Zoom in"
              tooltip={`Zoom in (${NAVIGATION_SHORTCUTS.zoomIn})`}
              onClick={nav.zoomIn}
            >
              <Plus className="h-4 w-4" aria-hidden />
            </BarButton>
            <span className={canvasNavDividerVariants()} aria-hidden />
            <BarButton
              label="Fit view"
              tooltip={`Zoom to fit (${NAVIGATION_SHORTCUTS.zoomToFit})`}
              onClick={nav.zoomToFit}
              shape="labelled"
            >
              <Maximize className="h-4 w-4" aria-hidden />
              <span>Fit</span>
            </BarButton>
            {toggleMinimap && (
              <>
                <span className={canvasNavDividerVariants()} aria-hidden />
                <BarButton
                  label="Minimap"
                  tooltip={`${showMinimap ? "Hide" : "Show"} minimap (${NAVIGATION_SHORTCUTS.toggleMinimap})`}
                  onClick={toggleMinimap}
                  pressed={showMinimap}
                >
                  <MapIcon className="h-4 w-4" aria-hidden />
                </BarButton>
              </>
            )}
          </div>
        </TooltipProvider>
      </Panel>
      {toggleMinimap && showMinimap && (
        <MiniMap
          position={position}
          ariaLabel="Minimap"
          pannable
          zoomable
          className={canvasMinimapVariants()}
          style={{ marginBottom: MINIMAP_BOTTOM }}
        />
      )}
    </>
  );
}
