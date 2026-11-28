/**
 * Width of the rendered node body in pixels. **Must match** the Tailwind
 * width class on `NodePrimitive` (`w-[240px]` in
 * `packages/components/src/components/flow-nodes/node-primitive.tsx`).
 * Drift between these two values puts ELK ports at one X and the React
 * Flow handle at a different X, so edges visibly miss the body's centre.
 */
export const NODE_WIDTH = 240;
export const NODE_HEIGHT = 80;
/**
 * Distance in pixels from the top of a node's body to the line its side
 * ports sit on in a horizontal layout — where edges actually attach. It is
 * half the *layout* height, not half the rendered height: a node that
 * renders taller than {@link NODE_HEIGHT} (a status tag adds a row) keeps
 * its ports on this line. The layout places the ports there and the
 * progress wave enters and leaves a ring there, so the two must read the
 * same constant.
 */
export const NODE_SIDE_PORT_OFFSET = NODE_HEIGHT / 2;
export const HORIZONTAL_GAP = 150;
export const VERTICAL_GAP = 0;
