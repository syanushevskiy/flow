import { resetSelection } from "./selection.store";
import { resetTool } from "./tool.store";
import { resetUiPrefs } from "./ui-prefs.store";
import { resetEditMode } from "./edit-mode.store";

export function resetEditor() {
  resetTool();
  resetSelection();
  resetUiPrefs();
  resetEditMode();
}
