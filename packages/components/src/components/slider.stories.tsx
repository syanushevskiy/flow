import type { Meta, StoryObj } from "@storybook/react-vite";
import { Slider } from "./slider";

const meta: Meta<typeof Slider> = {
  title: "Components/Slider",
  component: Slider,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof Slider>;

export const Default: Story = {
  args: { defaultValue: [33], min: 0, max: 100, step: 1, className: "w-[300px]" },
};

export const Vertical: Story = {
  args: {
    defaultValue: [50],
    min: 0,
    max: 100,
    step: 1,
    orientation: "vertical",
    className: "h-[200px]",
  },
};

export const Stepped: Story = {
  args: { defaultValue: [4], min: 0, max: 10, step: 1, className: "w-[300px]" },
};

export const Disabled: Story = {
  args: { defaultValue: [50], disabled: true, className: "w-[300px]" },
};
