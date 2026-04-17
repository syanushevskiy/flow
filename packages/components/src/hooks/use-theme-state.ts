import { useEffect, useState } from "react";

export interface ThemeState {
  theme: string;
  setTheme: (theme: string) => void;
}

export function useThemeState(defaultTheme: string): ThemeState {
  const [theme, setTheme] = useState(() => localStorage.getItem("flow-theme") || defaultTheme);

  useEffect(() => {
    const htmlElement = document.documentElement;
    htmlElement.classList.remove("light", "dark");
    htmlElement.classList.add(theme);
    localStorage.setItem("flow-theme", theme);
  }, [theme]);

  return { theme, setTheme };
}
