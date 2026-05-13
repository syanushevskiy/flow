import { restorePristine } from "../flow.store";
import { resetLayout } from "../layout.store";

/**
 * Composite Discard action: reverts the flow graph to its pristine
 * snapshot AND reverts the active layout (direction + spacing) to the
 * "initial" snapshot captured after the first auto-layout. Wraps both
 * sides of the discard contract so the toolbar/hook never have to
 * coordinate two stores themselves.
 */
export function discardAllChanges() {
  restorePristine();
  resetLayout();
}
