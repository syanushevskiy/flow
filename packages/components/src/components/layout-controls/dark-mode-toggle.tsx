import { Moon, Sun } from "lucide-react";
import { Button } from "../button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";

export interface DarkModeToggleProps {
  darkMode?: boolean;
  onDarkModeChange: (darkMode: boolean) => void;
  disabled?: boolean;
}

export function DarkModeToggle({ darkMode, onDarkModeChange, disabled }: DarkModeToggleProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          aria-pressed={!!darkMode}
          onClick={() => onDarkModeChange(!darkMode)}
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{darkMode ? "Light mode" : "Dark mode"}</TooltipContent>
    </Tooltip>
  );
}
