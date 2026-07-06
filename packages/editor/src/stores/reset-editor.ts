import { resetSelection } from "./selection.store";
import { resetTool } from "./tool.store";
import { resetUiPrefs } from "./ui-prefs.store";
import { resetEditMode } from "./edit-mode.store";
import { resetLayoutStore } from "./layout.store";
import { resetRenderGate } from "./render-gate.store";
import { resetExecution } from "./execution.store";

export function resetEditor() {
  resetTool();
  resetSelection();
  resetUiPrefs();
  resetEditMode();
  resetLayoutStore();
  resetRenderGate();
  resetExecution();
}
