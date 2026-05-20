/**
 * Width of the rendered node body in pixels. **Must match** the Tailwind
 * width class on `NodePrimitive` (`w-[240px]` in
 * `packages/components/src/components/flow-nodes/node-primitive.tsx`).
 * Drift between these two values puts ELK ports at one X and the React
 * Flow handle at a different X, so edges visibly miss the body's centre.
 */
export const NODE_WIDTH = 240;
export const NODE_HEIGHT = 80;
export const HORIZONTAL_GAP = 150;
export const VERTICAL_GAP = 0;
