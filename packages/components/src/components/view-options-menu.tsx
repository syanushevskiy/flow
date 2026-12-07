import { useId, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { EdgeRouting, RingType } from "com.db.tws.xsight.flow.api";
import { WAVE_SIZE, type LayoutDirection } from "com.db.tws.xsight.flow.core";
import { DirectionToggle } from "./layout-controls/direction-toggle";
import { NodeSpacingSlider } from "./layout-controls/node-spacing-slider";
import { EdgeRoutingPicker } from "./layout-controls/edge-routing-picker";
import { RingTypePicker } from "./layout-controls/ring-type-picker";
import { DarkModeToggle } from "./layout-controls/dark-mode-toggle";
import { CometAnimationToggle, animationHoldNote } from "./layout-controls/comet-animation-toggle";
import { WaveSizeSlider } from "./layout-controls/wave-size-slider";
import { useAnimationHold } from "./layout-controls/hooks/use-animation-hold";
import { useViewOptionsMenu } from "./layout-controls/hooks/use-view-options-menu";
import { cn } from "../lib/cn";
import {
  canvasButtonVariants,
  viewMenuHeadingVariants,
  viewMenuPanelVariants,
  viewOptionNoteVariants,
  viewOptionRowVariants,
} from "../lib/styles/view-options";

export { MAX_NODE_SPACING, NODE_SPACING_STEP } from "./layout-controls/node-spacing-slider";

export interface ViewOptionsMenuProps {
  direction: LayoutDirection;
  onDirectionChange: (direction: LayoutDirection) => void;
  /** Current node spacing in pixels. */
  nodeSpacing: number;
  onNodeSpacingChange: (nodeSpacing: number) => void;
  /** Current ELK edge-routing strategy. Optional — when omitted the setting is hidden. */
  edgeRouting?: EdgeRouting;
  onEdgeRoutingChange?: (edgeRouting: EdgeRouting) => void;
  /**
   * Current global ring-type override. `null`/`undefined` is treated as
   * the default (`"outer"`); the picker always shows a concrete choice.
   * Optional — when `onRingTypeChange` is omitted the setting is hidden.
   */
  ringType?: RingType | null;
  onRingTypeChange?: (ringType: RingType) => void;
  /** Current dark-mode flag. Optional — when `onDarkModeChange` is omitted the setting is hidden. */
  darkMode?: boolean;
  onDarkModeChange?: (darkMode: boolean) => void;
  /**
   * Current state of the wave-animation switch (the setting keeps its
   * original name, `cometAnimation`). Optional — when
   * `onCometAnimationChange` is omitted the switch is hidden.
   */
  cometAnimation?: boolean;
  onCometAnimationChange?: (cometAnimation: boolean) => void;
  /**
   * `true` while the animation is on but held back because too many
   * nodes are running (`ProgressWave.saturated`). The switch then looks
   * paused with the reason written under it; the wave-size slider is
   * disabled. (The same happens, on its own, when the user's system asks
   * for reduced motion.)
   */
  animationPaused?: boolean;
  /**
   * Current progress-wave size, as a multiple of its designed size.
   * Optional — when `onWaveSizeChange` is omitted the slider is hidden.
   */
  waveSize?: number;
  onWaveSizeChange?: (waveSize: number) => void;
  /** Disables every setting (not the trigger) — e.g. while a layout pass runs. */
  disabled?: boolean;
  className?: string;
}

function MenuSection({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className={viewMenuHeadingVariants()}>
        {title}
      </h3>
      {children}
    </section>
  );
}

function OptionRow({
  label,
  note,
  noteId,
  children,
}: {
  label: string;
  note?: string;
  noteId?: string;
  children: ReactNode;
}) {
  return (
    <div className={viewOptionRowVariants()}>
      <span className="text-sm">{label}</span>
      <div className="flex min-w-0 items-center">{children}</div>
      {note && (
        <p id={noteId} className={viewOptionNoteVariants()}>
          {note}
        </p>
      )}
    </div>
  );
}

/**
 * The canvas's View options: a "View" button that opens a non-modal
 * popover of everything that changes how the flow is drawn, grouped and
 * labelled —
 *
 * - **Layout** — direction, node spacing, edge routing (these re-run ELK);
 * - **Appearance** — theme, status-ring style;
 * - **Animation** — the wave-animation switch and the wave size.
 *
 * Settings a host leaves unwired (no `on…Change`) are not shown, and a
 * section with nothing in it is left out. Open/close behaviour lives in
 * `useViewOptionsMenu`.
 *
 * Not a React Flow `Panel` itself — place it in one (the canvas puts it
 * top-right, next to Search nodes). While open, the wrapper carries
 * `data-view-menu-open`, so the surrounding panel can raise itself above
 * the canvas overlays.
 */
export function ViewOptionsMenu({
  direction,
  onDirectionChange,
  nodeSpacing,
  onNodeSpacingChange,
  edgeRouting,
  onEdgeRoutingChange,
  ringType,
  onRingTypeChange,
  darkMode,
  onDarkModeChange,
  cometAnimation,
  onCometAnimationChange,
  animationPaused,
  waveSize,
  onWaveSizeChange,
  disabled,
  className,
}: ViewOptionsMenuProps) {
  const menu = useViewOptionsMenu();
  const heldBy = useAnimationHold(animationPaused);
  const holdNoteId = useId();
  const animating = cometAnimation ?? true;
  const holdNote = onCometAnimationChange ? animationHoldNote(animating, heldBy) : undefined;
  const showAppearance = !!onDarkModeChange || !!onRingTypeChange;
  const showAnimation = !!onCometAnimationChange || !!onWaveSizeChange;

  return (
    <div
      ref={menu.rootRef}
      className={cn("relative", className)}
      data-view-menu-open={menu.open || undefined}
      onKeyDown={menu.onKeyDown}
    >
      <button
        ref={menu.triggerRef}
        type="button"
        aria-label="View options"
        aria-haspopup="dialog"
        aria-expanded={menu.open}
        aria-controls={menu.open ? menu.panelId : undefined}
        onClick={menu.toggle}
        className={canvasButtonVariants({ active: menu.open })}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden />
        <span>View</span>
      </button>
      {menu.open && (
        <div
          ref={menu.panelRef}
          id={menu.panelId}
          role="dialog"
          aria-label="View options"
          tabIndex={-1}
          className={cn(viewMenuPanelVariants(), "focus:outline-none")}
          style={menu.panelStyle}
        >
          <MenuSection title="Layout">
            <OptionRow label="Direction">
              <DirectionToggle
                direction={direction}
                onDirectionChange={onDirectionChange}
                disabled={disabled}
              />
            </OptionRow>
            <OptionRow label="Node spacing">
              <NodeSpacingSlider
                nodeSpacing={nodeSpacing}
                onNodeSpacingChange={onNodeSpacingChange}
                disabled={disabled}
              />
            </OptionRow>
            {edgeRouting !== undefined && onEdgeRoutingChange && (
              <OptionRow label="Edge routing">
                <EdgeRoutingPicker
                  edgeRouting={edgeRouting}
                  onEdgeRoutingChange={onEdgeRoutingChange}
                  disabled={disabled}
                />
              </OptionRow>
            )}
          </MenuSection>
          {showAppearance && (
            <MenuSection title="Appearance">
              {onDarkModeChange && (
                <OptionRow label="Theme">
                  <DarkModeToggle
                    darkMode={darkMode}
                    onDarkModeChange={onDarkModeChange}
                    disabled={disabled}
                  />
                </OptionRow>
              )}
              {onRingTypeChange && (
                <OptionRow label="Status rings">
                  <RingTypePicker
                    ringType={ringType}
                    onRingTypeChange={onRingTypeChange}
                    disabled={disabled}
                  />
                </OptionRow>
              )}
            </MenuSection>
          )}
          {showAnimation && (
            <MenuSection title="Animation">
              {onCometAnimationChange && (
                <OptionRow label="Wave animation" note={holdNote} noteId={holdNoteId}>
                  <CometAnimationToggle
                    cometAnimation={animating}
                    onCometAnimationChange={onCometAnimationChange}
                    heldBy={heldBy}
                    aria-describedby={holdNote ? holdNoteId : undefined}
                    disabled={disabled}
                  />
                </OptionRow>
              )}
              {onWaveSizeChange && (
                <OptionRow label="Wave size">
                  <WaveSizeSlider
                    waveSize={waveSize ?? WAVE_SIZE.default}
                    onWaveSizeChange={onWaveSizeChange}
                    // Switched off or held still, there is no wave to size.
                    disabled={disabled || cometAnimation === false || heldBy !== undefined}
                  />
                </OptionRow>
              )}
            </MenuSection>
          )}
        </div>
      )}
    </div>
  );
}
