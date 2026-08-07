"use client";

import { createContext, useContext, useEffect, useState } from "react";

export const COLOR_THEMES = [
  { value: "default", label: "Mindloop", swatch: ["oklch(0.56 0.21 290)", "oklch(0.93 0.06 80)"] },
  { value: "tokyo", label: "Tokyo Night", swatch: ["oklch(0.5 0.16 260)", "oklch(0.9 0.05 195)"] },
  { value: "sakura", label: "Sakura", swatch: ["oklch(0.68 0.16 350)", "oklch(0.9 0.05 30)"] },
  { value: "forest", label: "Forest", swatch: ["oklch(0.55 0.13 150)", "oklch(0.9 0.06 90)"] },
  { value: "sunset", label: "Sunset", swatch: ["oklch(0.68 0.18 45)", "oklch(0.88 0.07 15)"] },
] as const;

export type ColorTheme = (typeof COLOR_THEMES)[number]["value"];

const STORAGE_KEY = "mindloop-color-theme";

const ColorThemeContext = createContext<{
  colorTheme: ColorTheme;
  setColorTheme: (theme: ColorTheme) => void;
} | null>(null);

export function ColorThemeProvider({ children }: { children: React.ReactNode }) {
  const [colorTheme, setColorThemeState] = useState<ColorTheme>("default");

  useEffect(() => {
    // Reads localStorage (client-only) to sync React state with what the
    // no-flash inline script already applied to the DOM before hydration.
    const stored = window.localStorage.getItem(STORAGE_KEY) as ColorTheme | null;
    if (stored && COLOR_THEMES.some((t) => t.value === stored)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setColorThemeState(stored);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", colorTheme);
  }, [colorTheme]);

  function setColorTheme(next: ColorTheme) {
    setColorThemeState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  return <ColorThemeContext.Provider value={{ colorTheme, setColorTheme }}>{children}</ColorThemeContext.Provider>;
}

export function useColorTheme() {
  const ctx = useContext(ColorThemeContext);
  if (!ctx) throw new Error("useColorTheme must be used within ColorThemeProvider");
  return ctx;
}

/** Sets data-theme before first paint so there's no flash of the default palette. Mirrors next-themes' own no-flash script. */
export const NO_FLASH_COLOR_THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}})()`;
