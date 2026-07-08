import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { NodeExecution } from "com.db.tws.xsight.flow.api";
import { BaseNode } from "../base-node";
import { NodeActionContext } from "../node-action-context";
import { FlowRenderPrefsProvider } from "../../flow-render-prefs-context";

function Harness({
  execution,
  cometAnimation = true,
}: {
  execution?: NodeExecution;
  cometAnimation?: boolean;
}) {
  return (
    <ReactFlowProvider>
      <FlowRenderPrefsProvider prefs={{ cometAnimation }}>
        <NodeActionContext.Provider value={{}}>
          <BaseNode nodeId="n1" title="Node" data={execution ? { execution } : {}} />
        </NodeActionContext.Provider>
      </FlowRenderPrefsProvider>
    </ReactFlowProvider>
  );
}

const counts = (entries: Array<[string, number]>): NodeExecution => ({
  counts: entries.map(([status, count]) => ({ status, count })),
});

const nodeRoot = (c: HTMLElement) => c.querySelector('[data-node-id="n1"]')!;
const ring = (c: HTMLElement) => c.querySelector("[data-status-ring]");
const flash = (c: HTMLElement) => c.querySelector("[data-ring-flash]");
const segment = (c: HTMLElement, status: string) =>
  c.querySelector(`[data-status-segment="${status}"]`)!;

describe("status-change animation — ring", () => {
  it("does NOT animate on first paint, even when the node loads already failed", () => {
    const { container } = render(<Harness execution={counts([["failed", 3]])} />);
    expect(nodeRoot(container)).toHaveAttribute("data-status", "failed");
    expect(ring(container)!.getAttribute("class")).not.toContain("animate-[ringAppear");
    expect(flash(container)).toBeNull();
  });

  it("fades the ring IN when a node OBTAINS a status on a live tick (any status)", () => {
    // Node loaded without an execution ring, then an overlay lights it up —
    // the moment the user most needs to see. An arriving success has no
    // colour to ease from, so it fades in rather than popping.
    const { container, rerender } = render(<Harness />);
    expect(nodeRoot(container)).not.toHaveAttribute("data-status");
    expect(ring(container)).toBeNull();

    rerender(<Harness execution={counts([["success", 4]])} />);
    expect(nodeRoot(container)).toHaveAttribute("data-status", "success");
    const el = ring(container)!;
    expect(el.getAttribute("class")).toContain("animate-[ringAppear");
    expect(el.getAttribute("class")).toContain("motion-reduce:animate-none");
  });

  it("flashes once when the ring ENTERS failed on a live tick", () => {
    const { container, rerender } = render(<Harness execution={counts([["running", 3]])} />);
    expect(flash(container)).toBeNull();

    rerender(<Harness execution={counts([["failed", 3]])} />);
    // Settled truth is synchronous…
    expect(nodeRoot(container)).toHaveAttribute("data-status", "failed");
    // …and the one-shot pulse mounted, inset-safe + reduced-motion gated.
    const el = flash(container)!;
    expect(el).not.toBeNull();
    expect(el.getAttribute("class")).toContain("animate-[ringFlash");
    expect(el.getAttribute("class")).toContain("motion-reduce:hidden");
  });

  it("both fades in AND flashes when a node OBTAINS a failed status directly (∅→failed)", () => {
    // Appear and flash are orthogonal signals, not a mutually-exclusive enum:
    // a ring that arrives already-failed both eases in (it appeared) and
    // pulses red (it entered failure). Both must fire on the same tick.
    const { container, rerender } = render(<Harness />);
    expect(ring(container)).toBeNull();

    rerender(<Harness execution={counts([["failed", 3]])} />);
    const el = ring(container)!;
    expect(el.getAttribute("class")).toContain("animate-[ringAppear");
    expect(flash(container)).not.toBeNull();
  });

  it("replays the flash on each RE-ENTRY into failed (running→failed→running→failed)", () => {
    const { container, rerender } = render(<Harness execution={counts([["running", 3]])} />);

    rerender(<Harness execution={counts([["failed", 1]])} />);
    const firstFlash = flash(container);
    expect(firstFlash).not.toBeNull(); // entered failure — pulse fires

    rerender(<Harness execution={counts([["running", 2]])} />);
    expect(flash(container)).toBeNull(); // left failure — pulse gone

    rerender(<Harness execution={counts([["failed", 2]])} />);
    const secondFlash = flash(container);
    // Re-entering failure mounts a fresh keyed pulse rect (a DISTINCT node),
    // so the one-shot animation fires again — the sticky `changed` latch does
    // not swallow the second pulse.
    expect(secondFlash).not.toBeNull();
    expect(secondFlash).not.toBe(firstFlash);
  });

  it("does not flash on a transition that is not into failure (running→success)", () => {
    const { container, rerender } = render(<Harness execution={counts([["running", 3]])} />);
    rerender(<Harness execution={counts([["success", 3]])} />);
    expect(nodeRoot(container)).toHaveAttribute("data-status", "success");
    expect(flash(container)).toBeNull();
  });

  it("suppresses the pulse when cometAnimation is off (large-flow kill-switch)", () => {
    const { container, rerender } = render(
      <Harness execution={counts([["running", 3]])} cometAnimation={false} />,
    );
    rerender(<Harness execution={counts([["failed", 3]])} cometAnimation={false} />);
    expect(nodeRoot(container)).toHaveAttribute("data-status", "failed"); // truth still settles
    expect(flash(container)).toBeNull(); // decoration suppressed
  });

  it("rapid double-tick settles to the newest value synchronously", () => {
    const { container, rerender } = render(<Harness execution={counts([["running", 3]])} />);
    rerender(<Harness execution={counts([["failed", 3]])} />);
    rerender(<Harness execution={counts([["success", 3]])} />);
    // Newest truth wins immediately — no queued/lagging animation.
    expect(nodeRoot(container)).toHaveAttribute("data-status", "success");
    expect(flash(container)).toBeNull(); // ended on success, not failed
  });
});

describe("status-change animation — count chip", () => {
  it("stays calm on a cold load of an in-progress run (chip mounts WITH data → state, not update)", () => {
    const { container } = render(
      <Harness
        execution={counts([
          ["failed", 1],
          ["running", 2],
        ])}
      />,
    );
    expect(segment(container, "failed").getAttribute("class")).not.toContain(
      "animate-[segmentFlash",
    );
    expect(segment(container, "running").getAttribute("class")).not.toContain(
      "animate-[segmentFlash",
    );
  });

  it("flashes all segments in when the node OBTAINS contexts on a live tick", () => {
    const { container, rerender } = render(<Harness />);
    rerender(
      <Harness
        execution={counts([
          ["failed", 1],
          ["running", 2],
        ])}
      />,
    );
    expect(segment(container, "failed").getAttribute("class")).toContain("animate-[segmentFlash");
    expect(segment(container, "running").getAttribute("class")).toContain("animate-[segmentFlash");
  });

  it("flashes only the segment whose count changed; text is the settled value", () => {
    const { container, rerender } = render(
      <Harness
        execution={counts([
          ["failed", 1],
          ["running", 3],
        ])}
      />,
    );
    rerender(
      <Harness
        execution={counts([
          ["failed", 2],
          ["running", 3],
        ])}
      />,
    );

    const failedSeg = segment(container, "failed");
    const runningSeg = segment(container, "running");
    // Settled text is synchronous (no numeric roll — the digit is final).
    expect(failedSeg.textContent).toContain("2 failed");
    expect(runningSeg.textContent).toContain("3 running");
    // Only the changed segment carries the flash; it's reduced-motion gated.
    expect(failedSeg.getAttribute("class")).toContain("animate-[segmentFlash");
    expect(failedSeg.getAttribute("class")).toContain("motion-reduce:animate-none");
    expect(runningSeg.getAttribute("class")).not.toContain("animate-[segmentFlash");
  });

  it("does not flash segments when cometAnimation is off", () => {
    const { container, rerender } = render(
      <Harness execution={counts([["failed", 1]])} cometAnimation={false} />,
    );
    rerender(<Harness execution={counts([["failed", 5]])} cometAnimation={false} />);
    expect(segment(container, "failed").textContent).toContain("5 failed"); // truth settles
    expect(segment(container, "failed").getAttribute("class")).not.toContain(
      "animate-[segmentFlash",
    );
  });
});
