# Making the BDD e2e Suite Stable — Tiger Team Analysis

> Deep multi-perspective analysis (Alexei, Dmitri, Katya, Sasha, Ren, Morgan,
> Vlad) on why the `playwright-bdd` e2e suite flakes and how to make it
> deterministic. Each finding below was verified against the actual code.

## TL;DR — the one-sentence diagnosis

**Almost every flake is "the test cannot observe an async boundary the app
already knows about."** The editor _already_ exposes a settle signal
(`data-layout-pending`, `flow-canvas.tsx:87`), but the suite consumes it
**inconsistently, with a subtly racy spelling, and often at the wrong test
layer.** Fix the _contract_ (one observable "idle"), centralize _one correct
wait_, and move rendered-truth assertions down to the 90-file Vitest layer that
already exists.

## What's actually true (verified)

| Claim                                                      | Status | Evidence                                                                                                                                                                                                                                 |
| ---------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App exposes an ELK-settle signal                           | ✅     | `data-layout-pending={layout.pending?"true":"false"}` — `flow-canvas.tsx:87`                                                                                                                                                             |
| The settle-wait is **duplicated with divergent semantics** | ✅     | Correct: `appendix-aware-layout.ts:35` `toHaveAttribute(...,"false")`. Racy: `appendix-side-alignment.ts:27`, `appendix-vertical-no-collision.ts:66,120`, `render-once.ts:61` use `[data-layout-pending="false"].first().toBeAttached()` |
| `FLOW_DATA_LOADED` fires **before** ELK settles            | ✅     | acked right after `syncFromIframe`, before the first worker pass — so `waitForFlowLoaded` returns "loaded" while layout is still in flight                                                                                               |
| A structural **node-add fires no relayout trigger**        | ✅     | `addNode` just `push`es (`flow.store.ts:163`); the only triggers are `initial`/`document-loaded`/`prefs-change` in `use-layout-controls.ts`. The `"initial"` reason is overloaded (`NEEDS_REFIT.initial=false`)                          |
| Geometry/ring/wave logic is **already unit-tested**        | ✅     | 90 Vitest files incl. `elk-layout.test.ts`, `derive-progress-wave.test.ts`, `compute-viewport.test.ts`                                                                                                                                   |
| **No CI** gating the suite                                 | ✅     | no `.github/workflows/`                                                                                                                                                                                                                  |
| Stale reused server can pass/fail silently                 | ✅     | `reuseExistingServer: !CI` (`playwright.config.ts:59`) — caused the 11‑min wedge                                                                                                                                                         |
| Iframe boundary hand-typed instead of via `getEditorFrame` | ✅     | `frameLocator("iframe[title='Flow Editor']")` repeated across step files; `render-once.ts` invents a 3rd spelling (`frames().find(...:5773)`)                                                                                            |

### The racy waiter, precisely

`[data-layout-pending]` lives on an **always-mounted** container that flips
`"true"↔"false"`. The selector `[data-layout-pending="false"]` + `.toBeAttached()`
**passes the instant you arrive if a relayout hasn't started yet** — you sail
past the "barrier" and read geometry mid-layout. It works today only because an
upstream `waitForFlowLoaded` usually buys enough time. That is luck, and it is
the un-patched twin of the "Save edited flow" flake. A correct barrier waits for
`true → false` (or a monotonic _epoch_ that advances).

## The convergent fix — three pillars

### Pillar 1 — One observable "idle" contract (Alexei)

The app has **three** disagreeing "ready"-ish signals: `FLOW_DATA_LOADED`
(postMessage ack, fires too early), `renderGateState.layoutReady` (not in the
DOM), and `data-layout-pending` (ELK in-flight only — ignores the `fitView`
tween, the double-rAF deferral, and WAAPI). Unify them:

- Add `activity.store.ts` — a reference-counted quiescence aggregator over every
  async source (`layout`, `flow-load`, `fit-view`, `animation`,
  `node-internals`). Wire it at the existing seams (`useLayoutEngine.runLayout`
  begin/end in `finally`; the `fitView` promise; `animation.finished`).
- Expose **one** derived attribute on the canvas root:
  `data-editor-state={isIdle()?"idle":"busy"}` plus a monotonic
  `data-flow-rev` bumped on every structural mutation. Tests assert
  `state==="idle" && rev>=N` — which also defeats "settled, but at the _stale_
  graph."
- **Fix the `FLOW_DATA_LOADED` lie**: gate the ack (and the host's "Loading
  flow…" clear) on `idle`, not on data-apply.
- **Split the overloaded `"initial"` reason**: add a `structural-add` reason;
  have `addNode`/`removeNode` emit `graph-mutated` so an Add deterministically
  drives `laying-out → idle`. This _eliminates_ the "Save edited flow"
  workaround rather than papering it.

### Pillar 2 — One correct wait + a thin typed DSL (Dmitri, Vlad, Sasha)

The suite's good instinct (zero `sleep`/`waitForTimeout`, real signal barriers)
is undermined by **duplication**: the most flakiness-critical line exists in 4
divergent copies, the iframe boundary is hand-typed ~dozen+ times, and timeouts
are re-typed at ~80 call sites contradicting the config's justified 15s ceiling.

- **Centralize `waitForLayoutSettled(page)` in `helpers/iframe.ts`**, epoch-correct,
  and delete all four copies. One implementation, one behavior.
- **A fluent, typed step DSL** (`steps/` only — never the `.feature` files):
  ```ts
  await editor(page).waitSettled();
  await editor(page).node(0).close(); // resolves *after* settle → no virtualization race
  await editor(page).drawer().save(); // awaits scrim teardown internally → scrim-intercept can't reappear
  ```
  Make the raw `FrameLocator`/title string **un-exportable** so nobody can
  re-hand-roll the frame. Brand `NodeIndex`/`NodeId`. Centralize magic selectors
  (`NODE_TITLE`, `CLOSE_NODE`, `DRAWER_SAVE`) — today `.text-sm.font-bold` (a
  Tailwind class) anchors the node title in 5 places.
- **Steps assert; fixtures wait.** Strip inline `timeout: N` literals (let the
  config ceiling apply — kills the cold-start/CPU-contention class). Collapse
  `const n = await x.count(); expect(y).toHaveCount(n)` TOCTOU snapshots
  (`mode-buttons.ts`, `inset-rings.ts`, `status-rings.ts`, `ring-type-picker.ts`).
- **Disable animations in test builds** (inject `*{animation-duration:0s}` +
  `getAnimations().forEach(a=>a.finish())` in the iframe-ready step — the hook
  already injects a minimap style). Invisible to Gherkin.
- **Stop asserting virtualized DOM counts**; assert user-visible state or host
  events. The `FLOW_DATA_SAVED` assertion in `edit-mode.feature` is the gold
  standard — but delete its apologetic comment once Pillar 1 lands.

### Pillar 3 — Right layer + trustworthy harness (Ren, Katya, Morgan)

- **Test-pyramid rebalance (Ren).** ~40 scenarios assert _rendered truth_ with no
  async content — `inset-rings` reads `style.overflow`, `status-rings` counts
  `svg rect`, `dark-mode-wave` waits for an `html.dark` class. The deciding
  functions are _already_ unit-tested (`elk-layout.test.ts`, etc.). Triage every
  flaky scenario: **"async truth, or just rendered truth?"** Push rendered-truth
  down to Vitest/component tests; use **visual-regression snapshots** for the
  pixel-tolerance geometry (`ALIGNMENT_TOLERANCE_PX = 8` is what snapshot diffs
  are _for_). Keep ~15–25 true-journey e2e (iframe postMessage contract, real
  React Flow drag/select/edit, the modal-scrim z-order bug) and _harden_ those.
- **Green means green (Katya, Morgan).** Add `.github/workflows/e2e.yml`:
  `pnpm build` → start **`preview`** servers off the built output (not `dev`) →
  `reuseExistingServer:false` → required status check. Add a **build-freshness
  stamp**: playground exposes `git rev-parse HEAD` at `/__build`; a global-setup
  fixture fails fast on mismatch ("stale server, run `:fresh`") instead of
  cascading. Locally, one `pnpm test:e2e:fresh` target that preflights
  (`lsof -ti:5773,5774 | xargs kill`), builds, serves fresh, runs; default
  `E2E_WORKERS=2` to tame contention races.
- **Flake detection, not flake masking.** `retries:2` currently _hides_ flakes.
  Add a nightly `--repeat-each=5` (×10 on the ELK/appendix specs); anything not
  5/5 gets a `@flaky` tag → a separate **non-gating quarantine project**
  (visible, tracked, with an exit SLA). Track **flake rate (<1%)**, p95 duration,
  cold-start.

## Where the team disagreed (decide consciously)

- **Ren vs. Sasha/Alexei/Vlad** — Ren: don't _harden_ the geometry e2e, _delete_
  them (wrong layer). The others: make the e2e signal correct. **Resolution:**
  complementary. Harden the ~20 journey scenarios (Pillars 1–2); migrate the ~40
  rendered-truth shells down (Pillar 3). Not either/or.
- **Dmitri vs. the config** — strip _all_ inline timeouts vs. keep a few
  intentional short ones. **Resolution:** strip by default; an inline timeout
  must carry a one-line justification or it's deleted.
- **Vlad's brevity vs. Dmitri's explicitness** — both agree the DSL lives only in
  `steps/`, the `.feature` files stay plain English for non-technical QAs, and
  "fluent ≠ cryptic." Aligned.

## Prioritized roadmap (merged, business-weighted per Morgan)

**P0 — "green means green" + kill the active race (cheap, highest trust ROI)**

1. Build-freshness stamp + `pnpm test:e2e:fresh` preflight (kills the stale-server
   wedge, #4).
2. CI: build → `preview` → run, `reuseExistingServer:false`, required green.
3. Centralize **one epoch-correct `waitForLayoutSettled`**; replace the 4 racy
   copies (`appendix-side-alignment`, `appendix-vertical-no-collision` ×2,
   `render-once`).

**P1 — make async boundaries observable + collapse duplication** 4. `activity.store` idle aggregator → single `data-editor-state="idle"` +
`data-flow-rev`; fix the `FLOW_DATA_LOADED` early-ack. 5. `structural-add` layout reason from `addNode`/`removeNode`; retire the
overloaded `"initial"`. 6. `editor(page)` fixture/DSL (`waitSettled`/`node(i)`/`drawer().save()`);
un-export raw `frameLocator`; steps assert-only; strip inline timeouts. 7. Disable animations in test builds; replace Tailwind-class / `transform`-string
anchors with `data-testid`.

**P2 — right layer + sustained health** 8. Migrate ~40 rendered-truth geometry/ring/wave scenarios to Vitest/component +
visual-regression; keep ~15–25 journey e2e. 9. Nightly `--repeat-each` flake detection + `@flaky` quarantine project; track
flake-rate <1%, p95 duration, cold-start. 10. E2E Operations runbook in `doc/testing.md` + named (rotating) infra owner;
`bddgen` in a pre-commit hook; shared step glossary for QA.

## Persona one-liners

- **Alexei (Architect):** "Define one app-exposed `idle` contract; flakiness is an
  observability gap, not a sleep shortage."
- **Dmitri (Senior Dev):** "The flake is the one barrier you didn't turn into a
  named, correct helper — duplicated until one copy is wrong."
- **Katya (Team Lead):** "No CI and a reused stale server means 'is it green?' is
  answered on a laptop. Build fresh, gate green, quarantine flakes."
- **Sasha (QA):** "The right primitive already exists (`data-layout-pending`); wire
  it into the node-count step and assert the _model_, not the virtualized DOM."
- **Ren (Contrarian):** "Flakiness is a layer-misplacement signal. Push rendered
  truth to the 90 Vitest files you already own; harden only the postMessage core."
- **Morgan (Product):** "A pass that can be a lie is worse than a red. Guarantee
  green-means-green, protect QA trust, publish a <1% flake rate."
- **Vlad (Fluency):** "Centralize the iframe boundary and the settle wait behind
  one fluent `editor(page)` DSL — fix-once-fix-everywhere only works if it's one
  place."
