import type {
  EdgeRouting,
  EdgeRoutingData,
  FixedLayoutNode,
  FlowEdge,
} from "com.db.tws.xsight.flow.api";
import { NODE_WIDTH, NODE_HEIGHT, NODE_SIDE_PORT_OFFSET } from "../constants/layout";

export type LayoutDirection = "horizontal" | "vertical";

export const DEFAULT_EDGE_ROUTING: EdgeRouting = "ORTHOGONAL";

/**
 * Smallest `nodeSpacing` the toolbar slider (and ELK) will accept. Lowered
 * to 20px so users can pack dense flows tightly; the default density is
 * still {@link DEFAULT_NODE_SPACING}, this is only the floor.
 */
export const MIN_NODE_SPACING = 20;

/**
 * Default `nodeSpacing` when the host doesn't specify one — the spacing a
 * freshly-loaded flow lays out with. Comfortable enough to leave room for
 * status rings and edge labels.
 */
export const DEFAULT_NODE_SPACING = 80;

/**
 * Between-layer spacing is always twice the within-layer node spacing so
 * the layout stays visually consistent across direction toggles.
 */
const BETWEEN_LAYERS_RATIO = 2;

let elkWorkerFactory: ((url?: string) => Worker) | undefined;

/**
 * Register a factory that creates an ELK Web Worker so layout runs **off the
 * main thread** (ELK's layered algorithm is otherwise a multi-second
 * main-thread freeze on large graphs). The worker asset is bundler-specific,
 * so this is wired from the app layer — see `apps/main/src/main.tsx`. When
 * left unset, {@link applyElkLayout} falls back to running ELK synchronously
 * on the main thread, so the library still works standalone.
 */
export function setElkWorkerFactory(factory: (url?: string) => Worker): void {
  elkWorkerFactory = factory;
}

const ELK_DIRECTION: Record<LayoutDirection, "RIGHT" | "DOWN"> = {
  horizontal: "RIGHT",
  vertical: "DOWN",
};

/**
 * Per-layout-direction port-side identifiers. ELK uses one outgoing side
 * (source) and one incoming side (target); each edge references the
 * appropriate port by id.
 */
const PORT_SIDES: Record<LayoutDirection, { source: PortSide; target: PortSide }> = {
  horizontal: { source: "EAST", target: "WEST" },
  vertical: { source: "SOUTH", target: "NORTH" },
};

type PortSide = "NORTH" | "SOUTH" | "EAST" | "WEST";

const PORT_ID_SUFFIX: Record<PortSide, string> = {
  NORTH: "n",
  SOUTH: "s",
  EAST: "e",
  WEST: "w",
};

const portId = (nodeId: string, side: PortSide) => `${nodeId}__${PORT_ID_SUFFIX[side]}`;

export interface NodeBodyOffset {
  /** Pixels from bbox left to where the renderer places the node body. */
  x: number;
  /** Pixels from bbox top to where the renderer places the node body. */
  y: number;
}

/** Per-side reserved space around a node box (pixels). Omitted sides = 0. */
export interface ElkMargin {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/** Serialises an {@link ElkMargin} into ELK's `[top=…,left=…,bottom=…,right=…]` literal. */
function elkMarginValue(m: ElkMargin): string {
  const top = m.top ?? 0;
  const right = m.right ?? 0;
  const bottom = m.bottom ?? 0;
  const left = m.left ?? 0;
  return `[top=${top},left=${left},bottom=${bottom},right=${right}]`;
}

export interface ElkLayoutOptions {
  /**
   * Spacing in pixels between sibling nodes in the same layer. Clamped to
   * {@link MIN_NODE_SPACING}. Between-layer spacing is derived as
   * `nodeSpacing * 2`.
   */
  nodeSpacing?: number;
  /**
   * Per-node height bumps in pixels. Each entry inflates ELK's bounding
   * box for that node so the resulting layout reserves room for content
   * rendered *outside* the node body (e.g. a `NodeAppendix` panel below
   * the node, or a status ring around it). Nodes not present in the map
   * use the default {@link NODE_HEIGHT}. The added pixels are applied to
   * the ELK input only; the returned `FixedLayoutNode[]` keep their
   * original shape.
   */
  nodeHeightOverrides?: ReadonlyMap<string, number>;
  /** Mirror of {@link nodeHeightOverrides} along the horizontal axis. */
  nodeWidthOverrides?: ReadonlyMap<string, number>;
  /**
   * Per-node offset of the actual node body inside the inflated bbox.
   * The renderer will place the body at `(elk.x + offset.x, elk.y + offset.y)`.
   *
   * Used so an outer-status-ring node's bbox can be inflated symmetrically
   * (ring on every side) while ELK still keeps adjacent nodes/edges clear
   * of the ring: the bbox stays the same, but the body sits in the
   * centre of the inflated box rather than the top-left. ELK ports are
   * computed from the same offset so each port lands on the actual
   * React Flow handle, not the bbox edge.
   *
   * Nodes absent from the map default to `{x: 0, y: 0}` — body at bbox
   * top-left, which is correct when only appendix inflation applies
   * (appendix sits below/right of the body, not around it).
   */
  nodeBodyOffsets?: ReadonlyMap<string, NodeBodyOffset>;
  /**
   * Per-node margins (pixels) reserved *around* the node box without
   * enlarging it. Unlike {@link nodeHeightOverrides} / {@link nodeWidthOverrides},
   * a margin keeps the box — and therefore the ELK ports — exactly on the
   * node body's edges, while still keeping siblings/layers clear of the
   * reserved area. Used for a side appendix that overhangs *below* the node
   * body in vertical layout: inflating the height would push the bottom
   * (outgoing) port into the box interior and corrupt the edge's start
   * point; a bottom margin reserves the same space with the port left on
   * the body edge.
   */
  nodeMargins?: ReadonlyMap<string, ElkMargin>;
  /**
   * Strategy ELK uses to route edges. Defaults to {@link DEFAULT_EDGE_ROUTING}.
   * The returned `edgeRoutings` map carries the bend points / control points
   * each strategy emits — see {@link EdgeRouting}.
   */
  edgeRouting?: EdgeRouting;
}

export interface ElkLayoutResult {
  /**
   * Nodes with `position` updated from ELK and shifted by the per-node
   * {@link NodeBodyOffset} so the rendered body lands inside the inflated
   * bbox (rings/appendix space sit around the body, not beyond the bbox).
   */
  nodes: FixedLayoutNode[];
  /** Per-edge routing data keyed by `FlowEdge.id`. Edges ELK did not lay out are absent. */
  edgeRoutings: Map<string, EdgeRoutingData>;
}

/**
 * Re-runs the layout for the given nodes/edges using ELK (elkjs).
 * Lazy-imports elkjs so consumers that never call this function don't
 * pay the ~400KB bundle cost.
 *
 * Each node is given two explicit ELK ports — one on each
 * layout-direction-aligned side — positioned exactly where the React Flow
 * handle sits (`bodyOffset + NODE_W/2` or `NODE_H/2`). Combined with
 * `portConstraints: FIXED_POS`, this guarantees ELK's per-edge endpoints
 * coincide with the actual handle, so ORTHOGONAL routes stay strictly 90°
 * and edges never cut through a status ring (the bbox now fully contains
 * the ring around the body).
 */
export async function applyElkLayout(
  nodes: FixedLayoutNode[],
  edges: FlowEdge[],
  direction: LayoutDirection = "horizontal",
  options: ElkLayoutOptions = {},
): Promise<ElkLayoutResult> {
  const { default: ELK } = await import("elkjs/lib/elk.bundled.js");
  // Off the main thread when a worker factory was registered (see
  // setElkWorkerFactory); otherwise ELK runs synchronously on the main
  // thread (the standalone-library fallback).
  const elk = elkWorkerFactory ? new ELK({ workerFactory: elkWorkerFactory }) : new ELK();

  const nodeSpacing = Math.max(MIN_NODE_SPACING, options.nodeSpacing ?? DEFAULT_NODE_SPACING);
  const betweenLayers = nodeSpacing * BETWEEN_LAYERS_RATIO;
  const edgeRouting = options.edgeRouting ?? DEFAULT_EDGE_ROUTING;
  const sourceSide = PORT_SIDES[direction].source;
  const targetSide = PORT_SIDES[direction].target;

  const graph = {
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": ELK_DIRECTION[direction],
      "elk.layered.spacing.nodeNodeBetweenLayers": String(betweenLayers),
      "elk.spacing.nodeNode": String(nodeSpacing),
      "elk.edgeRouting": edgeRouting,
      "elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",
      // Direction-specific port-side policy:
      // - horizontal: keep this `false`. Without it, ELK flips port
      //   sides for non-flow edges (skip-/back-edges) and SPLINES
      //   curves dip into the source's status ring on their way out.
      // - vertical: default (true) — ELK needs side-flexibility to
      //   route around appendix-inflated bboxes cleanly; pinning the
      //   sides forces awkward routes for the same edges.
      "elk.layered.allowNonFlowPortsToSwitchSides": direction === "horizontal" ? "false" : "true",
      // Default splines.mode is SLOPPY (fast cubic that may cross bbox
      // interiors → spline curves dip through the source's status
      // ring). CONSERVATIVE keeps splines strictly outside bboxes.
      "elk.layered.edgeRouting.splines.mode": "CONSERVATIVE",
    },
    children: nodes.map((n) => {
      const offset = options.nodeBodyOffsets?.get(n.id) ?? { x: 0, y: 0 };
      const width = NODE_WIDTH + (options.nodeWidthOverrides?.get(n.id) ?? 0);
      const height = NODE_HEIGHT + (options.nodeHeightOverrides?.get(n.id) ?? 0);
      // The body offset doubles as the per-side ring/handle offset: the
      // body is centred in the inflated bbox by `offset` on every side,
      // and the React Flow handle is pushed `offset` further out (sitting
      // on the ring perimeter for outer-ring nodes, on the body edge for
      // others). Ports go where the handle is so ELK's edge endpoints
      // coincide exactly with the visible attachment point — and for
      // outer-ring nodes they land on the bbox edge, not inside it, so
      // SPLINES no longer dips the curve through the ring zone.
      const bodyCenterX = offset.x + NODE_WIDTH / 2;
      const bodyCenterY = offset.y + NODE_SIDE_PORT_OFFSET;
      const bodyRight = offset.x + NODE_WIDTH;
      const bodyBottom = offset.y + NODE_HEIGHT;
      const portCoords: Record<PortSide, { x: number; y: number }> = {
        EAST: { x: bodyRight + offset.x, y: bodyCenterY },
        WEST: { x: 0, y: bodyCenterY },
        SOUTH: { x: bodyCenterX, y: bodyBottom + offset.y },
        NORTH: { x: bodyCenterX, y: 0 },
      };
      const margin = options.nodeMargins?.get(n.id);
      return {
        id: n.id,
        width,
        height,
        layoutOptions: {
          "elk.portConstraints": "FIXED_POS",
          ...(margin ? { "org.eclipse.elk.margins": elkMarginValue(margin) } : {}),
        },
        ports: [
          {
            id: portId(n.id, sourceSide),
            ...portCoords[sourceSide],
            layoutOptions: { "elk.port.side": sourceSide },
          },
          {
            id: portId(n.id, targetSide),
            ...portCoords[targetSide],
            layoutOptions: { "elk.port.side": targetSide },
          },
        ],
      };
    }),
    edges: edges.map((e) => ({
      id: e.id,
      sources: [portId(e.source, sourceSide)],
      targets: [portId(e.target, targetSide)],
    })),
  };

  const laidOut = await elk.layout(graph);
  const positions = new Map<string, { x: number; y: number }>(
    (laidOut.children ?? []).map((c) => [c.id, { x: c.x ?? 0, y: c.y ?? 0 }]),
  );

  const edgeRoutings = new Map<string, EdgeRoutingData>();
  for (const e of laidOut.edges ?? []) {
    if (!e.id || !e.sections || e.sections.length === 0) continue;
    edgeRoutings.set(e.id, {
      mode: edgeRouting,
      sections: e.sections.map((s) => ({
        startPoint: { x: s.startPoint?.x ?? 0, y: s.startPoint?.y ?? 0 },
        endPoint: { x: s.endPoint?.x ?? 0, y: s.endPoint?.y ?? 0 },
        bendPoints: s.bendPoints?.map((p) => ({ x: p.x ?? 0, y: p.y ?? 0 })),
      })),
    });
  }

  const positionedNodes = nodes.map((n) => {
    const p = positions.get(n.id);
    if (!p) return n;
    const offset = options.nodeBodyOffsets?.get(n.id) ?? { x: 0, y: 0 };
    return { ...n, position: { x: p.x + offset.x, y: p.y + offset.y } };
  });

  return { nodes: positionedNodes, edgeRoutings };
}
