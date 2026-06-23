import { progressWaveHierarchy } from "./progress-wave-hierarchy";
import type { FlowDataExample } from "../types";

/**
 * Dark-mode variant of the progress wave for visual comparison. Reuses the
 * Progress Wave flow data and adds `config.darkMode: true` so the editor
 * renders with a dark background.
 */
export const darkModeWaveWorkflow: FlowDataExample = {
  name: "Dark Mode Wave",
  description:
    "Progress wave animation rendered in dark mode. Same layout as the Progress Wave example for side-by-side comparison.",
  config: { darkMode: true },
  data: progressWaveHierarchy.data,
};
