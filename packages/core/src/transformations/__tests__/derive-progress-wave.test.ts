import { describe, expect, it, vi } from "vitest";
import type { RingStatus, WaveTiming } from "com.db.tws.xsight.flow.api";
import { DEFAULT_WAVE_SPEED } from "../../constants/wave";
import {
  deriveProgressWave,
  EMPTY_PROGRESS_WAVE,
  isSameProgressWave,
  SATURATED_PROGRESS_WAVE,
  type DeriveOptions,
  type ProgressWave,
  type ProgressWaveEdge,
  type ProgressWaveNode,
  type WaveLengths,
  type WaveNodeLength,
} from "../derive-progress-wave";

/** A node and the status ring it shows (none by default). */
const node = (id: string, ring?: RingStatus): ProgressWaveNode => (ring ? { id, ring } : { id });

const edge = (id: string, source: string, target: string): ProgressWaveEdge => ({
  id,
  source,
  target,
});

/** Length lookups over two plain tables; anything not listed is unmeasured. */
const measured = (
  nodes: Record<string, WaveNodeLength> = {},
  edges: Record<string, number> = {},
): WaveLengths => ({ node: (id) => nodes[id], edge: (id) => edges[id] });

/** When the wavefront leaves a segment, in seconds. */
const endOf = (timing: WaveTiming | undefined): number => timing!.start + timing!.duration;

/** Every number the wave carries, to assert none of them went NaN / Infinity. */
const numbersIn = (wave: ProgressWave): number[] =>
  [...wave.nodeWave.values(), ...wave.edgeWave.values()].flatMap((timing) => [
    timing.start,
    timing.duration,
    timing.cycle,
  ]);

/** A ring 600 px round that takes 300 px to cross — one second at the test speed. */
const RING: WaveNodeLength = { transit: 300, lap: 600 };

/** Round numbers: 300 px/s, no minimum cycle, one second of rest. */
const SIMPLE: DeriveOptions = { speed: 300, minCycle: 0, rest: 1 };

describe("deriveProgressWave", () => {
  describe("which lines carry the wave", () => {
    it("returns the empty wave when no node's ring is running", () => {
      const wave = deriveProgressWave(
        [node("a"), node("b", "success"), node("c", "failed")],
        [edge("e", "a", "b")],
      );
      expect(wave).toBe(EMPTY_PROGRESS_WAVE);
      expect(wave.saturated).toBe(false);
    });

    it("never emits an `effectiveStatus` field — derivation is wave-only", () => {
      // The user requirement: derivation must not override node status.
      // Guard against accidental re-introduction of an override map.
      const wave = deriveProgressWave([node("a"), node("b", "running")], [edge("e", "a", "b")]);
      expect((wave as unknown as Record<string, unknown>).effectiveStatus).toBeUndefined();
    });

    it("emits timing only for ring-bearing nodes on the route; skips the rest", () => {
      // a (no ring) → b (success) → c (no ring) → d (running)
      const wave = deriveProgressWave(
        [node("a"), node("b", "success"), node("c"), node("d", "running")],
        [edge("e1", "a", "b"), edge("e2", "b", "c"), edge("e3", "c", "d")],
      );
      expect([...wave.nodeWave.keys()].sort()).toEqual(["b", "d"]);
      expect([...wave.edgeWave.keys()].sort()).toEqual(["e1", "e2", "e3"]);
    });

    it("crosses a failed ring like any other ring on the way", () => {
      const wave = deriveProgressWave(
        [node("bad", "failed"), node("run", "running")],
        [edge("e1", "bad", "run")],
      );
      expect(wave.nodeWave.has("bad")).toBe(true);
    });

    it("prefers the ring-bearing predecessor on a diamond", () => {
      // sending has two preds — enrich (no ring) listed first, audit
      // (success) second. The route should still go through audit.
      const wave = deriveProgressWave(
        [
          node("start"),
          node("validate", "success"),
          node("enrich"),
          node("audit", "success"),
          node("sending", "running"),
        ],
        [
          edge("e1", "start", "validate"),
          edge("e-enrich-sending", "enrich", "sending"),
          edge("e-audit-sending", "audit", "sending"),
          edge("e-validate-enrich", "validate", "enrich"),
          edge("e-validate-audit", "validate", "audit"),
        ],
      );
      expect(wave.nodeWave.has("audit")).toBe(true);
      expect(wave.edgeWave.has("e-audit-sending")).toBe(true);
      expect(wave.nodeWave.has("enrich")).toBe(false);
      expect(wave.edgeWave.has("e-enrich-sending")).toBe(false);
    });

    it("falls back to the first predecessor when none bears a ring", () => {
      const wave = deriveProgressWave(
        [node("first"), node("second"), node("run", "running")],
        [edge("e-first", "first", "run"), edge("e-second", "second", "run")],
      );
      expect(wave.edgeWave.has("e-first")).toBe(true);
      expect(wave.edgeWave.has("e-second")).toBe(false);
    });

    it("does not carry the wave past the running node", () => {
      const wave = deriveProgressWave(
        [node("src"), node("run", "running"), node("after", "success")],
        [edge("e1", "src", "run"), edge("e2", "run", "after")],
      );
      expect(wave.edgeWave.has("e2")).toBe(false);
      expect(wave.nodeWave.has("after")).toBe(false);
    });

    it("handles several running anchors on separate routes", () => {
      const wave = deriveProgressWave(
        [node("a"), node("b", "running"), node("c"), node("d", "running")],
        [edge("e1", "a", "b"), edge("e2", "c", "d")],
      );
      expect(wave.nodeWave.size).toBe(2);
      expect(wave.edgeWave.size).toBe(2);
    });

    it("breaks a cycle instead of looping forever", () => {
      const wave = deriveProgressWave(
        [node("a", "success"), node("b", "running")],
        [edge("e1", "b", "a"), edge("e2", "a", "b")],
      );
      expect(wave.nodeWave.size).toBe(2);
      expect([...wave.edgeWave.keys()]).toEqual(["e2"]);
    });

    it("gives two running nodes on one cycle a single, consistent route", () => {
      // a → b → a, both running. Whichever is traced first routes the other.
      const wave = deriveProgressWave(
        [node("a", "running"), node("b", "running")],
        [edge("a-b", "a", "b"), edge("b-a", "b", "a")],
        SIMPLE,
      );
      // `a` is reached along b→a, and `b` is where that route starts.
      expect([...wave.edgeWave.keys()]).toEqual(["b-a"]);
      expect(wave.nodeWave.get("b")!.start).toBe(0);
      expect(wave.nodeWave.get("a")!.start).toBeGreaterThan(0);
      expect(numbersIn(wave).every(Number.isFinite)).toBe(true);
    });

    it("routes an edge whose source node is unknown without failing", () => {
      const wave = deriveProgressWave([node("run", "running")], [edge("e1", "ghost", "run")]);
      expect(wave.edgeWave.has("e1")).toBe(true);
      expect(wave.nodeWave.has("ghost")).toBe(false);
    });
  });

  describe("the stress-test escape", () => {
    const crowd = (count: number) => ({
      nodes: Array.from({ length: count }, (_, i) => [
        node(`src-${i}`),
        node(`run-${i}`, "running"),
      ]).flat(),
      edges: Array.from({ length: count }, (_, i) => edge(`e-${i}`, `src-${i}`, `run-${i}`)),
    });

    it("returns the saturated wave past maxAnimatedPaths", () => {
      const { nodes, edges } = crowd(13);
      const wave = deriveProgressWave(nodes, edges, { maxAnimatedPaths: 12 });
      expect(wave).toBe(SATURATED_PROGRESS_WAVE);
      expect(wave.saturated).toBe(true);
      expect(wave.nodeWave.size).toBe(0);
      expect(wave.edgeWave.size).toBe(0);
    });

    it("still animates exactly at the limit", () => {
      const { nodes, edges } = crowd(12);
      const wave = deriveProgressWave(nodes, edges, { maxAnimatedPaths: 12 });
      expect(wave.saturated).toBe(false);
      expect(wave.nodeWave.size).toBe(12);
    });

    it("limits to twelve routes by default", () => {
      const { nodes, edges } = crowd(13);
      expect(deriveProgressWave(nodes, edges)).toBe(SATURATED_PROGRESS_WAVE);
    });

    it("asks for no lengths at all when there is nothing to animate", () => {
      const lengths = { node: vi.fn(), edge: vi.fn() };
      const { nodes, edges } = crowd(13);
      deriveProgressWave(nodes, edges, { lengths });
      deriveProgressWave([node("a"), node("b", "success")], [edge("e", "a", "b")], { lengths });
      expect(lengths.node).not.toHaveBeenCalled();
      expect(lengths.edge).not.toHaveBeenCalled();
    });
  });

  describe("timing — one wavefront at one constant speed", () => {
    // a (no ring) → b (ring) → c (no ring) → d (running)
    const nodes = [node("a"), node("b", "success"), node("c"), node("d", "running")];
    const edges = [edge("e1", "a", "b"), edge("e2", "b", "c"), edge("e3", "c", "d")];
    const lengths = measured(
      { b: RING, c: { transit: 240 }, d: RING },
      { e1: 300, e2: 150, e3: 600 },
    );
    const wave = deriveProgressWave(nodes, edges, { ...SIMPLE, lengths });

    it("gives every stretch a duration of its length divided by the speed", () => {
      expect(wave.edgeWave.get("e1")!.duration).toBeCloseTo(1, 3);
      expect(wave.nodeWave.get("b")!.duration).toBeCloseTo(1, 3);
      expect(wave.edgeWave.get("e2")!.duration).toBeCloseTo(0.5, 3);
      expect(wave.edgeWave.get("e3")!.duration).toBeCloseTo(2, 3);
    });

    it("starts the wave on the outgoing edge of a source that has no ring", () => {
      expect(wave.edgeWave.get("e1")!.start).toBe(0);
    });

    it("starts each stretch the moment the previous one ends", () => {
      expect(wave.nodeWave.get("b")!.start).toBeCloseTo(endOf(wave.edgeWave.get("e1")), 3);
      expect(wave.edgeWave.get("e2")!.start).toBeCloseTo(endOf(wave.nodeWave.get("b")), 3);
    });

    it("spends travel time under a ring-less node without lighting it up", () => {
      expect(wave.nodeWave.has("c")).toBe(false);
      // 240 px under `c` at 300 px/s.
      expect(wave.edgeWave.get("e3")!.start).toBeCloseTo(endOf(wave.edgeWave.get("e2")) + 0.8, 3);
    });

    it("lands on the running ring when the last edge ends", () => {
      expect(wave.nodeWave.get("d")!.start).toBeCloseTo(endOf(wave.edgeWave.get("e3")), 3);
      expect(wave.nodeWave.get("d")!.start).toBeCloseTo(5.3, 3);
    });

    it("repeats every crossing once per cycle: the longest trip plus the rest", () => {
      const crossings = [...wave.edgeWave.values(), wave.nodeWave.get("b")!];
      expect(new Set(crossings.map((timing) => timing.cycle))).toEqual(new Set([6.3]));
    });

    it("gives a ring-bearing source the first slot", () => {
      const ringed = deriveProgressWave(
        [node("src", "success"), node("run", "running")],
        [edge("e1", "src", "run")],
        { ...SIMPLE, lengths: measured({ src: RING }, { e1: 300 }) },
      );
      expect(ringed.nodeWave.get("src")!.start).toBe(0);
      expect(ringed.edgeWave.get("e1")!.start).toBeCloseTo(1, 3);
    });

    it("asks only about the nodes and edges the wave travels", () => {
      const lookedUp = { node: vi.fn(() => RING), edge: vi.fn(() => 300) };
      deriveProgressWave(
        [node("src"), node("run", "running"), node("elsewhere", "success"), node("far")],
        [edge("on", "src", "run"), edge("off", "elsewhere", "far")],
        { lengths: lookedUp },
      );
      expect(new Set(lookedUp.edge.mock.calls.map(([id]) => id))).toEqual(new Set(["on"]));
      expect(lookedUp.node.mock.calls.map(([id]) => id)).not.toContain("elsewhere");
      expect(lookedUp.node.mock.calls.map(([id]) => id)).not.toContain("far");
    });
  });

  describe("cycle and speed options", () => {
    const pair = [node("src"), node("run", "running")];
    const link = [edge("e1", "src", "run")];
    const edgeOf = (length: number) => measured({}, { e1: length });

    it("never lets the cycle drop below minCycle", () => {
      const wave = deriveProgressWave(pair, link, {
        speed: 300,
        minCycle: 5,
        rest: 1,
        lengths: edgeOf(300),
      });
      expect(wave.edgeWave.get("e1")!.cycle).toBe(5);
    });

    it("adds the rest after the longest trip", () => {
      const wave = deriveProgressWave(pair, link, {
        speed: 300,
        minCycle: 0,
        rest: 2.5,
        lengths: edgeOf(300),
      });
      expect(wave.edgeWave.get("e1")!.cycle).toBe(3.5);
    });

    it("uses the default speed, minimum cycle and rest when no option is given", () => {
      const wave = deriveProgressWave(pair, link, { lengths: edgeOf(DEFAULT_WAVE_SPEED * 6) });
      // 6 s of travel + 1 s of rest; above the 4 s minimum.
      expect(wave.edgeWave.get("e1")!.cycle).toBe(7);
      expect(wave.edgeWave.get("e1")!.duration).toBeCloseTo(6, 3);
    });

    it("raises the speed, not the duration, for a trip longer than maxTravel", () => {
      const wave = deriveProgressWave(pair, link, {
        speed: 300,
        minCycle: 0,
        rest: 1,
        maxTravel: 8,
        lengths: edgeOf(30_000),
      });
      // 30 000 px would take 100 s at 300 px/s; it is held to 8 s instead.
      expect(wave.edgeWave.get("e1")!.duration).toBeCloseTo(8, 3);
      expect(wave.edgeWave.get("e1")!.cycle).toBe(9);
    });

    it.each([
      ["a speed of zero", { speed: 0 }],
      ["a negative speed", { speed: -300 }],
      ["a maxTravel of zero", { maxTravel: 0 }],
      ["a negative rest", { rest: -1 }],
      ["a NaN minimum cycle", { minCycle: Number.NaN }],
    ])("falls back to the default for %s", (_label, bad) => {
      const wave = deriveProgressWave(pair, link, { ...bad, lengths: edgeOf(300) });
      expect(wave).toEqual(deriveProgressWave(pair, link, { lengths: edgeOf(300) }));
      expect(numbersIn(wave).every(Number.isFinite)).toBe(true);
    });
  });

  describe("a running ring keeps circling", () => {
    it("re-enters its ring every lap: its cycle is its lap", () => {
      const ring = deriveProgressWave([node("only", "running")], []).nodeWave.get("only")!;
      expect(ring.cycle).toBe(ring.duration);
    });

    it("times one lap as the whole fraction of the canvas cycle nearest the natural pace", () => {
      // Trip 5.3 s + 1 s rest → cycle 6.3 s. A 600 px lap naturally takes
      // 2 s; three laps of 2.1 s is the nearest that fits.
      const wave = deriveProgressWave(
        [node("src"), node("run", "running")],
        [edge("e1", "src", "run")],
        { ...SIMPLE, lengths: measured({ run: RING }, { e1: 1590 }) },
      );
      expect(wave.nodeWave.get("run")!.duration).toBeCloseTo(2.1, 3);
      expect(wave.edgeWave.get("e1")!.cycle / wave.nodeWave.get("run")!.duration).toBeCloseTo(3, 6);
    });

    it("never laps slower than once per canvas cycle", () => {
      // A huge ring would naturally take longer than the cycle to lap.
      const wave = deriveProgressWave([node("run", "running")], [], {
        speed: 300,
        minCycle: 2,
        rest: 1,
        lengths: measured({ run: { transit: 3000, lap: 6000 } }),
      });
      expect(wave.nodeWave.get("run")!.duration).toBe(2);
    });

    it("gives a lone running node (no incoming edge) just its loop, landing at zero", () => {
      const wave = deriveProgressWave([node("only", "running")], []);
      expect(wave.nodeWave.size).toBe(1);
      expect(wave.edgeWave.size).toBe(0);
      expect(wave.nodeWave.get("only")!.start).toBe(0);
    });

    it("keeps a calm lap on a deep flow, where the wavefront itself is sped up", () => {
      // Twenty hops of default lengths: the trip is far longer than
      // maxTravel allows at the base speed, so the wavefront runs ~4× faster.
      const hops = Array.from({ length: 20 }, (_, i) => i);
      const nodes = [
        node("n0"),
        ...hops.map((i) => node(`n${i + 1}`, i === 19 ? "running" : "success")),
      ];
      const edges = hops.map((i) => edge(`e${i}`, `n${i}`, `n${i + 1}`));
      const wave = deriveProgressWave(nodes, edges);

      const wavefrontSpeed = 140 / wave.edgeWave.get("e0")!.duration;
      expect(wavefrontSpeed).toBeGreaterThan(DEFAULT_WAVE_SPEED * 3);
      // The ring still laps at about its natural 680 px / 300 px/s ≈ 2.3 s —
      // not at the wavefront's pace, which would spin it in about half a second.
      expect(wave.nodeWave.get("n20")!.duration).toBeGreaterThan(1.5);
    });

    it("carries the wave through a running ring further upstream at that ring's own pace", () => {
      // src → first (running) → second (running)
      const wave = deriveProgressWave(
        [node("src"), node("first", "running"), node("second", "running")],
        [edge("e1", "src", "first"), edge("e2", "first", "second")],
        { ...SIMPLE, lengths: measured({ first: RING, second: RING }, { e1: 300, e2: 300 }) },
      );
      // Longest trip 900 px = 3 s → cycle 4 s → two laps of 2 s each.
      const first = wave.nodeWave.get("first")!;
      expect(first.start).toBeCloseTo(1, 3);
      expect(first.duration).toBeCloseTo(2, 3);
      // Crossing `first` is half a lap of its circling swell: 1 s.
      expect(wave.edgeWave.get("e2")!.start).toBeCloseTo(first.start + 1, 3);
      expect(wave.nodeWave.get("second")!.start).toBeCloseTo(3, 3);
    });
  });

  describe("a route through running rings on the way to another anchor", () => {
    const REST = 1;
    /** `count` nodes in a row after a plain source; the last `running` of them are running. */
    const chain = (count: number, running: number) => {
      const ids = Array.from({ length: count }, (_, i) => `n${i + 1}`);
      return {
        nodes: [
          node("n0"),
          ...ids.map((id, i) => node(id, i >= count - running ? "running" : "success")),
        ],
        edges: ids.map((id, i) => edge(`e${i}`, `n${i}`, id)),
      };
    };
    /** The canvas cycle — every edge declares it. */
    const cycleOf = (wave: ProgressWave): number => [...wave.edgeWave.values()][0].cycle;
    /** When the wavefront lands on the last anchor it reaches. */
    const lastLanding = (wave: ProgressWave, anchorIds: string[]): number =>
      Math.max(...anchorIds.map((id) => wave.nodeWave.get(id)!.start));

    it.each([
      ["a deep flow whose last three steps are running", 20, 3],
      ["twelve running steps in a row", 12, 12],
      ["two running steps in a row", 2, 2],
    ])("on %s, lands on the last anchor with the rest to spare", (_label, count, running) => {
      const { nodes, edges } = chain(count, running);
      const wave = deriveProgressWave(nodes, edges, { rest: REST });
      const anchors = nodes.filter((n) => n.ring === "running").map((n) => n.id);
      // Never still on its way when the next wavefront leaves.
      expect(lastLanding(wave, anchors) + REST).toBeLessThanOrEqual(cycleOf(wave) + 0.01);
    });

    it("never laps a ring the wave passes through slower than its natural pace", () => {
      // A slower lap would hold the wave behind it up beyond what the cycle allows for.
      const { nodes, edges } = chain(12, 12);
      const wave = deriveProgressWave(nodes, edges);
      const naturalLap = 680 / DEFAULT_WAVE_SPEED;
      for (const id of nodes.slice(1, -1).map((n) => n.id)) {
        expect(wave.nodeWave.get(id)!.duration).toBeLessThanOrEqual(naturalLap + 0.001);
      }
    });

    it("still gives every ring a whole number of laps per cycle", () => {
      const { nodes, edges } = chain(12, 12);
      const wave = deriveProgressWave(nodes, edges);
      for (const id of nodes.slice(1).map((n) => n.id)) {
        const laps = cycleOf(wave) / wave.nodeWave.get(id)!.duration;
        expect(Math.abs(laps - Math.round(laps))).toBeLessThan(1e-6);
      }
    });

    it("leaves each ring when its circling swell reaches the way out", () => {
      const { nodes, edges } = chain(3, 3);
      const wave = deriveProgressWave(nodes, edges, {
        lengths: measured({ n1: RING, n2: RING, n3: RING }),
      });
      const first = wave.nodeWave.get("n1")!;
      // The way across is half the lap, so the swell takes half a lap's time.
      expect(wave.edgeWave.get("e1")!.start).toBeCloseTo(first.start + first.duration / 2, 3);
    });
  });

  describe("asking for lengths", () => {
    it("asks about each node and each edge only once", () => {
      const lookedUp = { node: vi.fn(() => RING), edge: vi.fn(() => 300) };
      deriveProgressWave(
        [node("src"), node("mid", "success"), node("first", "running"), node("last", "running")],
        [edge("e1", "src", "mid"), edge("e2", "mid", "first"), edge("e3", "first", "last")],
        { lengths: lookedUp },
      );
      const asked = (calls: string[][]) => calls.map(([id]) => id).sort();
      expect(asked(lookedUp.edge.mock.calls as string[][])).toEqual(["e1", "e2", "e3"]);
      expect(asked(lookedUp.node.mock.calls as string[][])).toEqual(["first", "last", "mid"]);
    });
  });

  describe("routes that share an upstream stretch", () => {
    // intake → parse ┬→ price (running)
    //                └→ verify → publish (running)
    const wave = deriveProgressWave(
      [
        node("intake"),
        node("parse", "success"),
        node("price", "running"),
        node("verify", "success"),
        node("publish", "running"),
      ],
      [
        edge("intake-parse", "intake", "parse"),
        edge("parse-price", "parse", "price"),
        edge("parse-verify", "parse", "verify"),
        edge("verify-publish", "verify", "publish"),
      ],
      SIMPLE,
    );

    it("times the shared stretch once", () => {
      expect(wave.edgeWave.size).toBe(4);
      expect(wave.edgeWave.get("intake-parse")!.start).toBe(0);
      expect(wave.nodeWave.get("parse")!.start).toBeCloseTo(
        endOf(wave.edgeWave.get("intake-parse")),
        3,
      );
    });

    it("forks both branches at the same moment", () => {
      expect(wave.edgeWave.get("parse-price")!.start).toBe(
        wave.edgeWave.get("parse-verify")!.start,
      );
    });

    it("reaches the nearer anchor before the farther one", () => {
      expect(wave.nodeWave.get("price")!.start).toBeLessThan(wave.nodeWave.get("publish")!.start);
    });
  });

  describe("lengths nobody measured", () => {
    const nodes = [node("src"), node("mid", "success"), node("run", "running")];
    const edges = [edge("e1", "src", "mid"), edge("e2", "mid", "run")];

    it("uses the same default for every missing length", () => {
      const wave = deriveProgressWave(nodes, edges);
      expect(wave.edgeWave.get("e1")!.duration).toBe(wave.edgeWave.get("e2")!.duration);
      expect(wave.edgeWave.get("e1")!.duration).toBeGreaterThan(0);
    });

    it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
      "treats a length of %s as unmeasured and stays finite",
      (bad) => {
        const wave = deriveProgressWave(nodes, edges, {
          lengths: { node: () => ({ transit: bad, lap: bad }), edge: () => bad },
        });
        expect(wave).toEqual(deriveProgressWave(nodes, edges));
        expect(numbersIn(wave).every(Number.isFinite)).toBe(true);
      },
    );

    it("falls back to a default lap when a running node declares only its transit", () => {
      const wave = deriveProgressWave([node("run", "running")], [], {
        lengths: measured({ run: { transit: 100 } }),
      });
      expect(wave).toEqual(deriveProgressWave([node("run", "running")], []));
    });
  });
});

describe("isSameProgressWave", () => {
  const timing = (start: number): WaveTiming => ({ start, duration: 1, cycle: 4 });
  const wave = (overrides: Partial<ProgressWave> = {}): ProgressWave => ({
    nodeWave: new Map([["n", timing(2)]]),
    edgeWave: new Map([["e", timing(0)]]),
    saturated: false,
    ...overrides,
  });

  it("is true for the very same object", () => {
    const one = wave();
    expect(isSameProgressWave(one, one)).toBe(true);
  });

  it("is true for two waves with equal timings on the same lines", () => {
    expect(isSameProgressWave(wave(), wave())).toBe(true);
  });

  it.each<[string, WaveTiming]>([
    ["start", { start: 2.5, duration: 1, cycle: 4 }],
    ["duration", { start: 2, duration: 1.5, cycle: 4 }],
    ["cycle", { start: 2, duration: 1, cycle: 5 }],
  ])("is false when a %s differs", (_field, changed) => {
    expect(isSameProgressWave(wave(), wave({ nodeWave: new Map([["n", changed]]) }))).toBe(false);
  });

  it("is false when the wave is on different lines", () => {
    expect(isSameProgressWave(wave(), wave({ nodeWave: new Map([["other", timing(2)]]) }))).toBe(
      false,
    );
    expect(isSameProgressWave(wave(), wave({ edgeWave: new Map() }))).toBe(false);
  });

  it("is false when only one of them is saturated", () => {
    expect(isSameProgressWave(EMPTY_PROGRESS_WAVE, SATURATED_PROGRESS_WAVE)).toBe(false);
  });
});
