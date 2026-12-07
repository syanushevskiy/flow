import { Moon, Sun } from "lucide-react";
import { SegmentedChoice, type SegmentedOption } from "./segmented-choice";

type Theme = "light" | "dark";

const THEMES: ReadonlyArray<SegmentedOption<Theme>> = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
];

export interface DarkModeToggleProps {
  darkMode?: boolean;
  onDarkModeChange: (darkMode: boolean) => void;
  disabled?: boolean;
}

/** The editor's theme — `☀ Light` / `☾ Dark`, in a group named `"Theme"`. */
export function DarkModeToggle({ darkMode, onDarkModeChange, disabled }: DarkModeToggleProps) {
  return (
    <SegmentedChoice
      label="Theme"
      options={THEMES}
      value={darkMode ? "dark" : "light"}
      onChange={(theme) => onDarkModeChange(theme === "dark")}
      disabled={disabled}
    />
  );
}
