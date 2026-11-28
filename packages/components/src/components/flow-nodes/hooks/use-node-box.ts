import { useEffect, useRef, useState } from "react";
import { DEFAULT_NODE_BORDER, type NodeBorder } from "../ring-geometry.utils";

/** What a status ring needs to know about the body it surrounds. */
export interface NodeBox {
  /** Height of the body's content box, in px. */
  height: number;
  /** The body's real border widths — not every node has the plain 1 px. */
  border: NodeBorder;
}

/** Assumed until the body has been measured (and in jsdom, where it never is). */
const UNMEASURED: NodeBox = { height: 100, border: DEFAULT_NODE_BORDER };

/** Border widths of an element, read from its layout boxes. */
const borderOf = (element: HTMLElement): NodeBorder => ({
  top: element.clientTop,
  left: element.clientLeft,
  right: element.offsetWidth - element.clientWidth - element.clientLeft,
  bottom: element.offsetHeight - element.clientHeight - element.clientTop,
});

const sameBox = (a: NodeBox, b: NodeBox): boolean =>
  a.height === b.height &&
  a.border.top === b.border.top &&
  a.border.right === b.border.right &&
  a.border.bottom === b.border.bottom &&
  a.border.left === b.border.left;

/**
 * Measures a node's body for its status ring, and keeps the measurement
 * current as the body resizes. Only observes while `observe` is true — a
 * node without a ring needs no measuring.
 */
export function useNodeBox(observe: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState(UNMEASURED);

  useEffect(() => {
    const element = ref.current;
    if (!element || !observe) return;
    const observer = new ResizeObserver(([entry]) => {
      const measured = { height: entry.contentRect.height, border: borderOf(element) };
      // Keep the previous object while nothing changed, so the ring does not re-render.
      setBox((previous) => (sameBox(previous, measured) ? previous : measured));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [observe]);

  return { ref, box };
}
