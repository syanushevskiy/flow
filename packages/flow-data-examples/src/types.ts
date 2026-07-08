import type { ExecutionState, FlowConfig, FlowData } from "com.db.tws.xsight.flow.api";

interface FlowDataExampleBase {
  name: string;
  description: string;
  data: FlowData;
  config?: FlowConfig;
}

/**
 * Fields present only on live-execution examples — and only together:
 * frames without a revision would be silently dropped by the editor's
 * revision gate, and a revision without frames is dead weight. The
 * {@link FlowDataExample} union makes that co-presence a compile error
 * instead of a doc-comment plea.
 */
interface ExecutionTimelineFields {
  /**
   * Document identity for live-execution examples. A host (or the
   * playground) sending this example must set it as `FlowDocument.revision`,
   * because standalone `EXECUTION_STATE` messages are only applied when
   * their `revision` echoes the loaded document's.
   */
  revision: string;
  /**
   * Scripted execution timeline: complete `ExecutionState` snapshots to
   * send after the document, in order (frame 0 may instead ride as the
   * document's `execution` passenger). Deterministic by design — replayer
   * UIs step through them and tests assert exact counts. Every frame's
   * `revision` echoes the example's `revision`.
   */
  executionFrames: ExecutionState[];
  /**
   * Scripted answers to `CONTEXT_SELECTED`, one focused snapshot per
   * selectable context (`focus.contextId` is the lookup key). Kept apart
   * from {@link executionFrames} so Play/Step walk only the aggregate
   * story — focus frames are sent on demand, when the user clicks a
   * context row, and never advance the timeline.
   */
  focusFrames?: ExecutionState[];
}

export type FlowDataExample =
  | (FlowDataExampleBase & { [K in keyof ExecutionTimelineFields]?: never })
  | (FlowDataExampleBase & ExecutionTimelineFields);
