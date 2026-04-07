import type { Preview } from "storybook/preview";
import "../src/globals.css";
import "@xyflow/react/dist/style.css";

const preview: Preview = {
  parameters: {
    layout: "centered",
  },
};

export default preview;
