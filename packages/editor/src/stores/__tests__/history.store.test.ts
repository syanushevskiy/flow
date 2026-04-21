import { beforeEach, describe, expect, it } from "vitest";
import type { HistoryEntry } from "com.db.tws.xsight.flow.api";
import { historyState, pushHistory, undo, redo } from "../history.store";

const entry = (type: HistoryEntry["type"], ts = 1): HistoryEntry => ({
  type,
  data: {},
  timestamp: ts,
});

beforeEach(() => {
  historyState.past = [];
  historyState.future = [];
});

describe("history.store", () => {
  it("starts empty", () => {
    expect(historyState.past).toEqual([]);
    expect(historyState.future).toEqual([]);
  });

  describe("pushHistory", () => {
    it("appends an entry to past", () => {
      const e = entry("ADD_NODE");
      pushHistory(e);
      expect(historyState.past).toEqual([e]);
    });

    it("clears the future stack on a new push", () => {
      historyState.future = [entry("ADD_NODE")];
      pushHistory(entry("DELETE_NODE"));
      expect(historyState.future).toEqual([]);
    });

    it("preserves push order", () => {
      pushHistory(entry("ADD_NODE", 1));
      pushHistory(entry("MOVE_NODE", 2));
      expect(historyState.past.map((e) => e.timestamp)).toEqual([1, 2]);
    });
  });

  describe("undo", () => {
    it("pops the last past entry and pushes it onto future", () => {
      const e = entry("ADD_NODE", 1);
      pushHistory(e);
      undo();
      expect(historyState.past).toEqual([]);
      expect(historyState.future).toEqual([e]);
    });

    it("is a no-op when past is empty", () => {
      undo();
      expect(historyState.past).toEqual([]);
      expect(historyState.future).toEqual([]);
    });

    it("stacks undone entries onto future in reverse chronological order", () => {
      pushHistory(entry("ADD_NODE", 1));
      pushHistory(entry("MOVE_NODE", 2));
      undo();
      undo();
      expect(historyState.future.map((e) => e.timestamp)).toEqual([2, 1]);
    });
  });

  describe("redo", () => {
    it("pops the last future entry and pushes it back onto past", () => {
      const e = entry("ADD_NODE", 1);
      pushHistory(e);
      undo();
      redo();
      expect(historyState.past).toEqual([e]);
      expect(historyState.future).toEqual([]);
    });

    it("is a no-op when future is empty", () => {
      redo();
      expect(historyState.past).toEqual([]);
      expect(historyState.future).toEqual([]);
    });
  });

  describe("interactions", () => {
    it("push after undo clears the redo stack", () => {
      pushHistory(entry("ADD_NODE", 1));
      undo();
      expect(historyState.future).toHaveLength(1);
      pushHistory(entry("MOVE_NODE", 2));
      expect(historyState.future).toEqual([]);
    });
  });
});
