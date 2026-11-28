import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { useNodeBox, type NodeBox } from "../use-node-box";

// ── A ResizeObserver driven by hand ────────────────────────────────────────

interface Observation {
  callback: ResizeObserverCallback;
  target: Element;
  disconnected: boolean;
}

let observations: Observation[];

class HandDrivenResizeObserver {
  private readonly observation: Observation;

  constructor(callback: ResizeObserverCallback) {
    this.observation = { callback, target: document.body, disconnected: false };
  }

  observe(target: Element): void {
    this.observation.target = target;
    observations.push(this.observation);
  }

  unobserve(): void {}

  disconnect(): void {
    this.observation.disconnected = true;
  }
}

/** Reports the observed body as `height` px of content, as the browser would after layout. */
function reportHeight(height: number): void {
  const { callback, target } = observations[observations.length - 1];
  const entry = { target, contentRect: { height } } as unknown as ResizeObserverEntry;
  act(() => callback([entry], {} as ResizeObserver));
}

/** Gives the body element the layout boxes jsdom never computes. */
function layOut(
  element: HTMLElement,
  box: {
    clientTop: number;
    clientLeft: number;
    offset: [number, number];
    client: [number, number];
  },
): void {
  const define = (name: string, value: number) =>
    Object.defineProperty(element, name, { configurable: true, value });
  define("clientTop", box.clientTop);
  define("clientLeft", box.clientLeft);
  define("offsetWidth", box.offset[0]);
  define("offsetHeight", box.offset[1]);
  define("clientWidth", box.client[0]);
  define("clientHeight", box.client[1]);
}

// ── A body that uses the hook ──────────────────────────────────────────────

let latest: NodeBox;

function Body({ observe }: { observe: boolean }) {
  const { ref, box } = useNodeBox(observe);
  latest = box;
  return <div ref={ref} data-testid="body" />;
}

beforeEach(() => {
  observations = [];
  vi.stubGlobal("ResizeObserver", HandDrivenResizeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useNodeBox", () => {
  it("assumes a 100 px body with the plain 1 px border until it has been measured", () => {
    render(<Body observe />);
    expect(latest).toEqual({ height: 100, border: { top: 1, right: 1, bottom: 1, left: 1 } });
  });

  it("does not observe a body that has no ring to size", () => {
    render(<Body observe={false} />);
    expect(observations).toHaveLength(0);
  });

  it("reports the body's content height once it is laid out", () => {
    const { getByTestId } = render(<Body observe />);
    layOut(getByTestId("body"), {
      clientTop: 1,
      clientLeft: 1,
      offset: [240, 97],
      client: [238, 95],
    });

    reportHeight(95);

    expect(latest.height).toBe(95);
  });

  it("reads the real border on every side — an accent on the left, say", () => {
    const { getByTestId } = render(<Body observe />);
    // 4 px left, 1 px elsewhere: 240 wide outside, 235 inside.
    layOut(getByTestId("body"), {
      clientTop: 1,
      clientLeft: 4,
      offset: [240, 97],
      client: [235, 95],
    });

    reportHeight(95);

    expect(latest.border).toEqual({ top: 1, right: 1, bottom: 1, left: 4 });
  });

  it("reads a border that is thicker all round", () => {
    const { getByTestId } = render(<Body observe />);
    layOut(getByTestId("body"), {
      clientTop: 2,
      clientLeft: 2,
      offset: [240, 99],
      client: [236, 95],
    });

    reportHeight(95);

    expect(latest.border).toEqual({ top: 2, right: 2, bottom: 2, left: 2 });
  });

  it("follows the body as it grows", () => {
    const { getByTestId } = render(<Body observe />);
    layOut(getByTestId("body"), {
      clientTop: 1,
      clientLeft: 1,
      offset: [240, 97],
      client: [238, 95],
    });

    reportHeight(95);
    reportHeight(140);

    expect(latest.height).toBe(140);
  });

  it("hands out the very same box when a report changes nothing", () => {
    // The ring's geometry is memoised on this object: a fresh but equal
    // one would rebuild every path, and re-measure the wave's track.
    const { getByTestId } = render(<Body observe />);
    layOut(getByTestId("body"), {
      clientTop: 1,
      clientLeft: 1,
      offset: [240, 97],
      client: [238, 95],
    });
    reportHeight(95);
    const box = latest;

    reportHeight(95);

    expect(latest).toBe(box);
  });

  it("starts observing when the node gains a ring, and stops when it loses it", () => {
    const { rerender } = render(<Body observe={false} />);
    expect(observations).toHaveLength(0);

    rerender(<Body observe />);
    expect(observations).toHaveLength(1);
    expect(observations[0].disconnected).toBe(false);

    rerender(<Body observe={false} />);
    expect(observations[0].disconnected).toBe(true);
  });

  it("stops observing when the node unmounts", () => {
    const { unmount } = render(<Body observe />);
    unmount();
    expect(observations[0].disconnected).toBe(true);
  });
});
