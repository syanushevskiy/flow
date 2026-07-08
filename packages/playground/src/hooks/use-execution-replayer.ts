import { useCallback, useEffect, useRef, useState } from "react";
import type { ExecutionState } from "com.db.tws.xsight.flow.api";
import { useFlow } from "com.db.tws.xsight.flow.client";
import type { FlowDataExample } from "com.db.tws.xsight.flow.data-examples";

/** Autoplay cadence. Slow enough to eyeball each frame's counts change. */
const REPLAY_TICK_MS = 1500;

/**
 * Stable empty timeline. A `?? []` inline would mint a new array every
 * render for frameless examples and re-run every effect depending on
 * `frames` — harmless today (the event effect is guarded), but identity
 * churn is a bug that merely hasn't happened yet.
 */
const NO_FRAMES: readonly ExecutionState[] = [];

/**
 * Drives an example's scripted `executionFrames` through the editor —
 * the manual-QA execution replayer. Play / Step walk the deterministic
 * timeline as standalone `EXECUTION_STATE` messages (the document itself
 * is sent once by the normal Send path, carrying `revision` so the
 * frames pass the editor's revision gate). Reset sends an EMPTY snapshot
 * — snapshot-replace semantics clear every badge, no special protocol.
 *
 * It also plays the host's role in the focus round-trip:
 *  - `CONTEXT_SELECTED` → sends the example's scripted `focusFrames`
 *    entry for that contextId — ANY context with a scripted journey is
 *    enterable. Sending a focus frame never advances the timeline; the
 *    aggregate position is kept so "back" restores exactly where the
 *    run was (falls back to focus frames living in the timeline for
 *    examples that predate `focusFrames`).
 *  - `CONTEXT_BACK` → re-sends the latest aggregate (focus-less) frame
 *    at or before the current position.
 */
export function useExecutionReplayer(example: FlowDataExample | null) {
  const { sendExecutionState, lastEvent } = useFlow();
  const frames = example?.executionFrames ?? NO_FRAMES;
  const focusFrames = example?.focusFrames ?? NO_FRAMES;
  const revision = example?.revision;

  /** Index of the last frame sent; -1 = nothing sent yet. */
  const [frameIndex, setFrameIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);

  // A different example (or a re-send) starts a fresh replay.
  useEffect(() => {
    setFrameIndex(-1);
    setPlaying(false);
  }, [example]);

  const sendFrame = useCallback(
    (index: number) => {
      const frame = frames[index];
      if (!frame) return;
      sendExecutionState(frame);
      setFrameIndex(index);
    },
    [frames, sendExecutionState],
  );

  const onStep = useCallback(() => {
    setPlaying(false);
    if (frameIndex + 1 < frames.length) sendFrame(frameIndex + 1);
  }, [frameIndex, frames.length, sendFrame]);

  const onPlayPause = useCallback(() => {
    setPlaying((wasPlaying) => !wasPlaying && frameIndex + 1 < frames.length);
  }, [frameIndex, frames.length]);

  const onReset = useCallback(() => {
    setPlaying(false);
    setFrameIndex(-1);
    // Snapshot-replace: an empty snapshot IS "clear the overlay".
    if (revision) sendExecutionState({ revision, nodes: {} });
  }, [revision, sendExecutionState]);

  // Autoplay: one frame per tick until the timeline runs dry.
  useEffect(() => {
    if (!playing) return;
    if (frameIndex + 1 >= frames.length) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => sendFrame(frameIndex + 1), REPLAY_TICK_MS);
    return () => window.clearTimeout(timer);
  }, [playing, frameIndex, frames.length, sendFrame]);

  // Focus round-trip simulation.
  const lastProcessedRef = useRef<unknown>(null);
  useEffect(() => {
    if (!lastEvent || lastEvent === lastProcessedRef.current) return;
    lastProcessedRef.current = lastEvent;
    if (frames.length === 0) return;

    if (lastEvent.type === "CONTEXT_SELECTED") {
      // FlowEvent is a distributive union — the type check narrowed payload.
      const { contextId } = lastEvent.payload;
      const focused =
        focusFrames.find((frame) => frame.focus?.contextId === contextId) ??
        frames.find((frame) => frame.focus?.contextId === contextId);
      if (focused) {
        setPlaying(false);
        // Deliberately NOT sendFrame: the focus detour must not move the
        // aggregate timeline position that CONTEXT_BACK restores.
        sendExecutionState(focused);
      }
    } else if (lastEvent.type === "CONTEXT_BACK") {
      const start = Math.min(frameIndex >= 0 ? frameIndex : frames.length - 1, frames.length - 1);
      for (let i = start; i >= 0; i--) {
        if (!frames[i].focus) {
          sendFrame(i);
          return;
        }
      }
    }
  }, [lastEvent, frames, focusFrames, frameIndex, sendFrame, sendExecutionState]);

  return {
    /** Whether the current example ships a replayable timeline. */
    available: frames.length > 0,
    frameCount: frames.length,
    frameIndex,
    playing,
    atEnd: frameIndex + 1 >= frames.length,
    onPlayPause,
    onStep,
    onReset,
  };
}
