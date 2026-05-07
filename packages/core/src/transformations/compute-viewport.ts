import type { FixedLayoutNode, Viewport } from "com.db.tws.xsight.flow.api";
import { NODE_WIDTH, NODE_HEIGHT } from "../constants/layout";

const PADDING = 50;
const DEFAULT_CANVAS_WIDTH = 1200;
const DEFAULT_CANVAS_HEIGHT = 800;

export function computeAutoFitViewport(nodes: FixedLayoutNode[]): Viewport {
  if (nodes.length === 0) {
    return { x: 0, y: 0, zoom: 1 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    minX = Math.min(minX, node.position.x);
    minY = Math.min(minY, node.position.y);
    maxX = Math.max(maxX, node.position.x + NODE_WIDTH);
    maxY = Math.max(maxY, node.position.y + NODE_HEIGHT);
  }

  const contentWidth = maxX - minX + PADDING * 2;
  const contentHeight = maxY - minY + PADDING * 2;

  const zoomX = DEFAULT_CANVAS_WIDTH / contentWidth;
  const zoomY = DEFAULT_CANVAS_HEIGHT / contentHeight;
  const zoom = Math.min(zoomX, zoomY, 1);

  const x = (DEFAULT_CANVAS_WIDTH - contentWidth * zoom) / 2 - minX * zoom + PADDING * zoom;
  const y = (DEFAULT_CANVAS_HEIGHT - contentHeight * zoom) / 2 - minY * zoom + PADDING * zoom;

  return { x, y, zoom };
}
