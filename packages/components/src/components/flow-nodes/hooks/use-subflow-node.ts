import { useCallback } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import type { RingStatus, RingType } from "com.db.tws.xsight.flow.api";
import { useNodeActions } from "../node-action-context";
import { getNodeRingGeometry, type NodeRingGeometry } from "../node-ring.utils";
import type { NodeBorder } from "../ring-geometry.utils";
import { useNodeBox } from "./use-node-box";

const RING_STATUSES = new Set<RingStatus>(["running", "failed", "success"]);

const fieldStr = (data: Record<string, unknown>, key: string, fallback = ""): string =>
  typeof data[key] === "string" ? (data[key] as string) : fallback;

const fieldStrOrUndef = (data: Record<string, unknown>, key: string): string | undefined =>
  typeof data[key] === "string" ? (data[key] as string) : undefined;

const resolveRingStatus = (status: string): RingStatus | undefined =>
  RING_STATUSES.has(status as RingStatus) ? (status as RingStatus) : undefined;

export interface UseSubflowNodeOptions {
  nodeId: string;
  data: Record<string, unknown>;
}

export interface UseSubflowNodeReturn {
  /** Display title (from `data.title`). */
  title: string;
  /** Display subtitle (from `data.subTitle`, default `"subflow"`). */
  subtitle: string;
  /** Host-recognised identifier for the target subflow (from `data.subflowId`). */
  subflowId: string;
  /** Optional ring status — present when `data.status` matches a `RingStatus`. */
  ringStatus: RingStatus | undefined;
  /**
   * Effective ring style after applying the global `ringType` override
   * (matches `useBaseNode`'s `resolvedRingType`): `"outer"` by default,
   * `"inset"` when the global override or `FlowConfig.ringType` is
   * `"inset"`. `undefined` when the node has no status ring.
   */
  ringType: RingType | undefined;
  /**
   * Geometry the renderer needs to keep `StatusRing` placement /
   * `Handle` position / `overflow` styling in lockstep with the
   * resolved ring style. See {@link getNodeRingGeometry}.
   */
  ringGeometry: NodeRingGeometry;
  /** Optional status-tag label override (from `data.statusLabel`). */
  statusLabel: string | undefined;
  /** Ref for the inner container — measured to size the StatusRing. */
  innerRef: React.RefObject<HTMLDivElement | null>;
  /** Measured inner height (px) — fed into StatusRing. */
  nodeHeight: number;
  /** Measured border widths of the body — fed into StatusRing. */
  nodeBorder: NodeBorder;
  /**
   * Click handler — emits `onOpenClick(nodeId, subflowId, origin)`
   * with the screen-space click point so the editor can anchor the
   * iris transition overlay to it.
   */
  onOpen: (e: MouseEvent<HTMLElement>) => void;
  /**
   * Keyboard handler — fires `onOpen`-equivalent on Enter or Space,
   * using the focused element's bounding-rect centre as the origin.
   */
  onKey: (e: KeyboardEvent<HTMLElement>) => void;
}

/**
 * All the logic for `SubflowNode` in one place — keeps the component
 * body to hook calls + JSX per `doc/guidelines.md`. Resolves the data
 * fields the renderer needs, picks the effective ring style from the
 * global `ringType` (so the subflow node respects the same Outer /
 * Inset toggle as every other ring-bearing node), sets up the
 * `ResizeObserver` for ring sizing, and wires the open-click handlers.
 */
export function useSubflowNode({ nodeId, data }: UseSubflowNodeOptions): UseSubflowNodeReturn {
  const ctx = useNodeActions();
  const title = fieldStr(data, "title");
  const subtitle = fieldStr(data, "subTitle", "subflow");
  const subflowId = fieldStr(data, "subflowId");
  const statusLabel = fieldStrOrUndef(data, "statusLabel");
  // Subflow nodes use their `data.status` directly — the progress-wave
  // derivation never overrides node status.
  const ringStatus = resolveRingStatus(fieldStr(data, "status"));
  // Mirror `useBaseNode`'s resolution rule — global override wins,
  // default is `"outer"`. Only ring-bearing nodes carry a ring type.
  const resolvedRingType: RingType = ctx.ringType ?? "outer";
  const ringType: RingType | undefined = ringStatus ? resolvedRingType : undefined;
  const ringGeometry = getNodeRingGeometry(ringType ?? null);

  const { ref: innerRef, box } = useNodeBox(ringStatus !== undefined);

  const fire = useCallback(
    (origin: { x: number; y: number }) => {
      if (subflowId && ctx.onOpenClick) ctx.onOpenClick(nodeId, subflowId, origin);
    },
    [ctx, nodeId, subflowId],
  );

  const onOpen = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      fire({ x: e.clientX, y: e.clientY });
    },
    [fire],
  );

  const onKey = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      fire({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    },
    [fire],
  );

  return {
    title,
    subtitle,
    subflowId,
    ringStatus,
    ringType,
    ringGeometry,
    statusLabel,
    innerRef,
    nodeHeight: box.height,
    nodeBorder: box.border,
    onOpen,
    onKey,
  };
}
