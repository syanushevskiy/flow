import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { RingType } from "com.db.tws.xsight.flow.api";
import { useNodeActions } from "../node-action-context";
import { getNodeRingGeometry, type NodeRingGeometry } from "../node-ring.utils";
import { useRingWaveData } from "./use-ring-wave-data";
import type { RingStatus } from "../status-ring";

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
  /** Ring-wave animation data, or `undefined` when no `ringWave*` fields present. */
  ringWave: ReturnType<typeof useRingWaveData>;
  /** Optional status-tag label override (from `data.statusLabel`). */
  statusLabel: string | undefined;
  /** Ref for the inner container — observed for height to size the StatusRing. */
  innerRef: React.RefObject<HTMLDivElement | null>;
  /** Measured inner height (px) — fed into StatusRing. */
  nodeHeight: number;
  /** Click handler — emits `onOpenClick(nodeId, subflowId)` when subflowId is set. */
  onOpen: () => void;
  /** Keyboard handler — fires `onOpen` on Enter or Space. */
  onKey: (e: KeyboardEvent) => void;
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
  const ringStatus = resolveRingStatus(fieldStr(data, "status"));
  // Mirror `useBaseNode`'s resolution rule — global override wins,
  // default is `"outer"`. Only ring-bearing nodes carry a ring type.
  const resolvedRingType: RingType = ctx.ringType ?? "outer";
  const ringType: RingType | undefined = ringStatus ? resolvedRingType : undefined;
  const ringGeometry = getNodeRingGeometry(ringType ?? null);
  const ringWave = useRingWaveData(data, true);

  const innerRef = useRef<HTMLDivElement>(null);
  const [nodeHeight, setNodeHeight] = useState(100);
  useEffect(() => {
    const el = innerRef.current;
    if (!el || !ringStatus) return;
    const obs = new ResizeObserver(([entry]) => setNodeHeight(entry.contentRect.height));
    obs.observe(el);
    return () => obs.disconnect();
  }, [ringStatus]);

  const onOpen = useCallback(() => {
    if (subflowId && ctx.onOpenClick) ctx.onOpenClick(nodeId, subflowId);
  }, [ctx, nodeId, subflowId]);

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onOpen();
      }
    },
    [onOpen],
  );

  return {
    title,
    subtitle,
    subflowId,
    ringStatus,
    ringType,
    ringGeometry,
    ringWave,
    statusLabel,
    innerRef,
    nodeHeight,
    onOpen,
    onKey,
  };
}
