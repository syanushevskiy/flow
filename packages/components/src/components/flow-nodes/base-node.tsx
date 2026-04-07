import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { Handle, Position } from "@xyflow/react";
import { Settings, Plus, X } from "lucide-react";
import { cn } from "../../lib/cn";
import { generateCometSvg } from "../../lib/generate-comet-svg";

const RING_GAP = 20;
const NODE_RADIUS = 8; // rounded-lg
const RING_RADIUS = NODE_RADIUS + RING_GAP;
const RING_STROKE = 2;

const RING_COLORS: Record<string, string> = {
  success: "hsl(var(--node-success))",
  running: "hsl(var(--node-running))",
  failed: "hsl(var(--node-failed))",
};

const WAVE_GLOW_COLORS: Record<string, string> = {
  running: "hsl(var(--node-running) / 0.8)",
};

export interface RingWaveData {
  offset: number;
  segment: number;
  cycle: number;
  tailCount?: number;
}

function StatusRing({
  status,
  height,
  ringWave,
}: {
  status: string;
  height: number;
  ringWave?: RingWaveData;
}) {
  const color = RING_COLORS[status];
  const nodeWidth = 240;
  const svgW = nodeWidth + (RING_GAP + RING_STROKE) * 2;
  const svgH = height + (RING_GAP + RING_STROKE) * 2;
  const offset = RING_GAP + RING_STROKE;

  const rectProps = {
    x: RING_STROKE / 2,
    y: RING_STROKE / 2,
    width: svgW - RING_STROKE,
    height: svgH - RING_STROKE,
    rx: RING_RADIUS,
    ry: RING_RADIUS,
    fill: "none" as const,
  };

  // Compute ring path from left-center to right-center via the top
  let cometHtml: string | undefined;
  if (ringWave) {
    const rx = RING_STROKE / 2;
    const ry = RING_STROKE / 2;
    const rw = svgW - RING_STROKE;
    const rh = svgH - RING_STROKE;
    const cr = RING_RADIUS;

    const ringPath = [
      `M ${rx} ${ry + rh / 2}`,
      `L ${rx} ${ry + cr}`,
      `A ${cr} ${cr} 0 0 1 ${rx + cr} ${ry}`,
      `L ${rx + rw - cr} ${ry}`,
      `A ${cr} ${cr} 0 0 1 ${rx + rw} ${ry + cr}`,
      `L ${rx + rw} ${ry + rh / 2}`,
    ].join(" ");

    cometHtml = generateCometSvg({
      path: ringPath,
      waveOffset: ringWave.offset,
      waveSegment: ringWave.segment,
      waveCycle: ringWave.cycle,
      tailCount: ringWave.tailCount,
    });
  }

  return (
    <svg
      className="absolute pointer-events-none"
      style={{ top: -offset, left: -offset, width: svgW, height: svgH }}
    >
      {/* Solid base ring — always visible, edge flows into this */}
      <rect {...rectProps} stroke={color} strokeWidth={RING_STROKE} />
      {/* Wave overlay — only for running, travels on top of the solid ring */}
      {status === "running" && (
        <rect
          {...rectProps}
          stroke={WAVE_GLOW_COLORS.running}
          strokeWidth={RING_STROKE + 4}
          pathLength={100}
          strokeDasharray="15 85"
          strokeLinecap="round"
          style={{ animation: "ringWave 2s linear infinite" }}
        />
      )}
      {/* Progress wave comet traversing the ring */}
      {cometHtml && (
        <g dangerouslySetInnerHTML={{ __html: cometHtml }} />
      )}
    </svg>
  );
}

export type RingStatus = "success" | "running" | "failed";

const STATUS_TAGS: Record<RingStatus, { label: string; color: string }> = {
  success: { label: "Completed", color: "text-node-success" },
  failed: { label: "Failed", color: "text-node-failed" },
  running: { label: "Attempted", color: "text-node-running" },
};

export interface BaseNodeProps {
  children?: ReactNode;
  className?: string;
  selected?: boolean;
  showSourceHandle?: boolean;
  showTargetHandle?: boolean;
  ringStatus?: RingStatus;
  ringWave?: RingWaveData;
  title?: string;
  subtitle?: string;
  onClose?: () => void;
  onSettingsClick?: () => void;
  onLinkStageClick?: () => void;
  isEditingTitle?: boolean;
  isEditingSubtitle?: boolean;
  onTitleChange?: (value: string) => void;
  onSubtitleChange?: (value: string) => void;
  onTitleDoubleClick?: () => void;
  onSubtitleDoubleClick?: () => void;
  onEditBlur?: () => void;
}

const FOLD_SIZE = 32;

export const BaseNode = forwardRef<HTMLDivElement, BaseNodeProps>(
  (
    {
      children,
      className,
      selected = false,
      showSourceHandle = true,
      showTargetHandle = true,
      ringStatus,
      ringWave,
      title,
      subtitle,
      onClose,
      onSettingsClick,
      onLinkStageClick,
      isEditingTitle = false,
      isEditingSubtitle = false,
      onTitleChange,
      onSubtitleChange,
      onTitleDoubleClick,
      onSubtitleDoubleClick,
      onEditBlur,
    },
    ref,
  ) => {
    const innerRef = useRef<HTMLDivElement>(null);
    const [nodeHeight, setNodeHeight] = useState(100);

    useEffect(() => {
      const el = innerRef.current;
      if (!el || !ringStatus) return;
      const obs = new ResizeObserver(([entry]) => {
        setNodeHeight(entry.contentRect.height);
      });
      obs.observe(el);
      return () => obs.disconnect();
    }, [ringStatus]);

    // Merge refs
    const setRefs = (node: HTMLDivElement | null) => {
      (innerRef as React.MutableRefObject<HTMLDivElement | null>).current =
        node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
    };

    const handleOffset = ringStatus ? RING_GAP : 0;

    return (
      <div
        ref={setRefs}
        className={cn(
          "relative w-[240px] rounded-lg border bg-card shadow-sm text-card-foreground",
          selected && "ring-2 ring-primary",
          className,
        )}
        style={ringStatus ? { overflow: "visible" } : undefined}
      >
        {ringStatus && (
          <StatusRing status={ringStatus} height={nodeHeight} ringWave={ringWave} />
        )}

        {showTargetHandle && (
          <Handle
            type="target"
            position={Position.Left}
            style={handleOffset ? { left: -handleOffset } : undefined}
          />
        )}

        {/* Folded corner triangle */}
        <svg
          className="absolute top-0 right-0 pointer-events-none"
          width={FOLD_SIZE}
          height={FOLD_SIZE}
          viewBox={`0 0 ${FOLD_SIZE} ${FOLD_SIZE}`}
        >
          <path
            d={`M0 0 L${FOLD_SIZE} ${FOLD_SIZE} L${FOLD_SIZE} 0 Z`}
            className="fill-muted stroke-border"
            strokeWidth="1"
          />
        </svg>
        {/* Close button inside the folded triangle area */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close node"
        >
          <X className="h-2.5 w-2.5" />
        </button>

        {/* Centered title and subtitle */}
        {title && (
          <div className="flex flex-col items-center justify-center px-3 pt-4 pb-2 min-h-[60px]">
            {isEditingTitle ? (
              <input
                className="text-sm font-bold text-center w-full bg-transparent border-b border-primary outline-none"
                defaultValue={title}
                autoFocus
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onBlur={(e) => {
                  onTitleChange?.(e.target.value);
                  onEditBlur?.();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onTitleChange?.((e.target as HTMLInputElement).value);
                    onEditBlur?.();
                  }
                  if (e.key === "Escape") onEditBlur?.();
                }}
              />
            ) : (
              <span
                className="text-sm font-bold leading-tight text-center"
                onDoubleClick={onTitleDoubleClick}
              >
                {title}
              </span>
            )}
            {isEditingSubtitle ? (
              <input
                className="text-xs text-center w-full bg-transparent border-b border-primary outline-none mt-0.5"
                defaultValue={subtitle}
                autoFocus
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onBlur={(e) => {
                  onSubtitleChange?.(e.target.value);
                  onEditBlur?.();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onSubtitleChange?.((e.target as HTMLInputElement).value);
                    onEditBlur?.();
                  }
                  if (e.key === "Escape") onEditBlur?.();
                }}
              />
            ) : (
              subtitle && (
                <span
                  className="text-xs text-muted-foreground text-center mt-0.5"
                  onDoubleClick={onSubtitleDoubleClick}
                >
                  {subtitle}
                </span>
              )
            )}
          </div>
        )}

        {/* Content slot */}
        {children && <div className="px-3 py-2">{children}</div>}

        {/* Status tag */}
        {ringStatus && (
          <div className={cn("flex justify-end px-3 pt-1", STATUS_TAGS[ringStatus].color)}>
            <span className="text-xs font-medium">{STATUS_TAGS[ringStatus].label}</span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center justify-between border-t px-3 py-2">
          <button
            type="button"
            onClick={onSettingsClick}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Settings"
          >
            <Settings className="h-3 w-3" />
            Settings
          </button>
          <button
            type="button"
            onClick={onLinkStageClick}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Link stage"
          >
            <Plus className="h-3 w-3" />
            Link stage
          </button>
        </div>

        {showSourceHandle && (
          <Handle
            type="source"
            position={Position.Right}
            style={handleOffset ? { right: -handleOffset } : undefined}
          />
        )}
      </div>
    );
  },
);

BaseNode.displayName = "BaseNode";
