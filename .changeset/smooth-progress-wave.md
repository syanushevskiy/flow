---
"com.db.tws.xsight.flow.api": minor
"com.db.tws.xsight.flow.core": minor
"com.db.tws.xsight.flow.components": minor
"com.db.tws.xsight.flow.editor": minor
"com.db.tws.xsight.flow.schema": minor
"com.db.tws.xsight.flow.data-examples": minor
---

Progress wave (formerly the "comet") redesign: the ring or edge line itself now swells and glows as one smooth wave, instead of circles riding on top of it.

**What changes for users**

- The wave is one continuous swell from the source to the running node. It travels at a constant speed, runs on every edge type (plain dashed edges used to be skipped), enters and leaves each ring where the edges attach, and follows vertical layouts, outer rings and all edge routings.
- A running node's ring keeps a swell circling it, timed so the circling swell meets the wave as it arrives. On a long flow the wave hurries along the path, but the ring keeps its own calm lap, and the swell never covers more than half of it.
- Two running nodes that share an upstream stretch share one wave along it; the wave forks where their paths part.
- The wave follows a live run: nodes the execution overlay marks as running are wave targets too, and a focused context narrows the wave to its own journey.
- Readable in dark mode (bright core, full glow) and in light mode (a deeper shade of the line for the core).
- New **wave size** control: a slider in the canvas toolbar and `FlowConfig.waveSize` (`0.5`–`1.5` in steps of `0.1`, default `1`). The default sits in the middle of the slider and reads 100%.
- The toolbar toggle is now labelled **wave animation** (the setting is still `FlowConfig.cometAnimation`). Off means still: no wave, and no marching dashes on any edge type — running and failed edges used to keep marching.
- Honours `prefers-reduced-motion`: the wave is not rendered and edge dashes hold still; rings and edges keep their status colours.
- With more than 12 running nodes the animations that run all the time pause (wave, running loops, edge dashes). One-shot cues still play — a failure still flashes on a busy run.
- A canvas that is switched on but held still (paused as above, or reduced motion) shows it: the toggle takes a paused look, its tooltip gives the reason, and the wave-size slider is disabled.
- The wavefront always lands on its last running node before the next one leaves, also when it has to cross running rings on the way.
- The canvas sliders (node spacing, wave size, zoom) now carry their name and a readable value ("120%", "120 pixels") on the element screen readers focus; the zoom in / out buttons are named too.

**Fixes found along the way**

- Status rings were two pixels too wide and sat past the node's right-hand border; they are now symmetric — also on nodes whose border is not the plain 1 px (start nodes with their accent, subflow nodes).
- Failed edges rendered as thin grey lines (React Flow's stylesheet overrode their colour and width); they are red and 2.5 px again.

**API**

- `api`: `FlowConfig.waveSize` added. `RingWaveData` is replaced by `WaveTiming` — `{ start, duration, cycle }`, all in seconds — used for rings and edges alike.
- `core`: `deriveProgressWave` takes nodes as `{ id, ring? }` (the caller says which ring a node shows) and options `speed`, `minCycle`, `maxTravel`, `rest`, `maxAnimatedPaths`, `lengths` (`baseCycle` removed). `lengths` is a pair of lookups, `{ node?(id), edge?(id) }`, asked only about what the wave travels. `ProgressWave` holds `WaveTiming`s and gains `saturated`. New exports: `isSameProgressWave`, `SATURATED_PROGRESS_WAVE`, `DEFAULT_WAVE_SPEED`, `WAVE_SIZE`, `clampWaveSize`, `NODE_SIDE_PORT_OFFSET`, types `WaveLengths` / `WaveNodeLength`.
- `components`: `CometSvg` and `WaveDot` are replaced by `WaveStreak` and `EdgeWave`. `StatusRing` takes `nodeId` (it finds its own place on the wave) and `border` instead of `ringWave`; `BaseNode` no longer takes `ringWave`. `LayoutControls` gains `waveSize` / `onWaveSizeChange` / `animationPaused`. New: `useCanvasAnimated`, `useWaveEnabled`, `resolveNodeRing`, `ringWaveLengths`, `bodyTransitLength`, `routedLength`, `MAX_TRACK_CLIP_SHARE`, types `NodeBorder` / `TrackEnds`. `FlowRenderPrefs` gains `waveSize` and `animationPaused`. The `ringWave` keyframes are gone; the `--wave-core`, `--wave-core-tint` and `--wave-halo-strength` theme tokens are new.
- `data-examples`: new examples `Wave Fork`, `Wave Running Chain`, `Wave Crowd`, `Wave Config`, `Wave Long Chain`.
