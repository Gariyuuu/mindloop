"use client";

import { createContext, useContext, useEffect, useState } from "react";

export const COLOR_THEMES = [
  { value: "default", label: "Mindloop", swatch: ["oklch(0.56 0.21 290)", "oklch(0.93 0.06 80)"], hasBackground: false },
  { value: "tokyo", label: "Tokyo Night", swatch: ["oklch(0.5 0.16 260)", "oklch(0.9 0.05 195)"], hasBackground: false },
  { value: "sakura", label: "Sakura", swatch: ["oklch(0.68 0.16 350)", "oklch(0.9 0.05 30)"], hasBackground: false },
  { value: "forest", label: "Forest", swatch: ["oklch(0.55 0.13 150)", "oklch(0.9 0.06 90)"], hasBackground: false },
  { value: "sunset", label: "Sunset", swatch: ["oklch(0.68 0.18 45)", "oklch(0.88 0.07 15)"], hasBackground: false },
  // The 20 below have a subtle tileable PNG background pattern (public/theme-backgrounds/).
  { value: "kyoto", label: "Kyoto", swatch: ["oklch(0.56 0.17 20)", "oklch(0.9 0.06 35)"], hasBackground: true },
  { value: "nordic", label: "Nordic", swatch: ["oklch(0.56 0.17 215)", "oklch(0.9 0.06 200)"], hasBackground: true },
  { value: "desert", label: "Desert", swatch: ["oklch(0.56 0.17 45)", "oklch(0.9 0.06 25)"], hasBackground: true },
  { value: "midnight", label: "Midnight", swatch: ["oklch(0.56 0.17 250)", "oklch(0.9 0.06 230)"], hasBackground: true },
  { value: "coral-reef", label: "Coral Reef", swatch: ["oklch(0.56 0.17 180)", "oklch(0.9 0.06 15)"], hasBackground: true },
  { value: "lavender", label: "Lavender Fields", swatch: ["oklch(0.56 0.17 280)", "oklch(0.9 0.06 300)"], hasBackground: true },
  { value: "autumn", label: "Autumn", swatch: ["oklch(0.56 0.17 35)", "oklch(0.9 0.06 15)"], hasBackground: true },
  { value: "aurora", label: "Aurora", swatch: ["oklch(0.56 0.17 150)", "oklch(0.9 0.06 280)"], hasBackground: true },
  { value: "rose-gold", label: "Rose Gold", swatch: ["oklch(0.56 0.17 350)", "oklch(0.9 0.06 45)"], hasBackground: true },
  { value: "emerald", label: "Emerald", swatch: ["oklch(0.56 0.17 155)", "oklch(0.9 0.06 90)"], hasBackground: true },
  { value: "cyberpunk", label: "Cyberpunk", swatch: ["oklch(0.56 0.17 320)", "oklch(0.9 0.06 190)"], hasBackground: true },
  { value: "vintage-paper", label: "Vintage Paper", swatch: ["oklch(0.56 0.17 40)", "oklch(0.9 0.06 50)"], hasBackground: true },
  { value: "ocean-depths", label: "Ocean Depths", swatch: ["oklch(0.56 0.17 220)", "oklch(0.9 0.06 190)"], hasBackground: true },
  { value: "volcanic", label: "Volcanic", swatch: ["oklch(0.56 0.17 15)", "oklch(0.9 0.06 30)"], hasBackground: true },
  { value: "mint", label: "Mint", swatch: ["oklch(0.56 0.17 160)", "oklch(0.9 0.06 170)"], hasBackground: true },
  { value: "peach", label: "Peach", swatch: ["oklch(0.56 0.17 30)", "oklch(0.9 0.06 45)"], hasBackground: true },
  { value: "slate", label: "Slate", swatch: ["oklch(0.56 0.17 230)", "oklch(0.9 0.06 220)"], hasBackground: true },
  { value: "amethyst", label: "Amethyst", swatch: ["oklch(0.56 0.17 290)", "oklch(0.9 0.06 260)"], hasBackground: true },
  { value: "honeycomb", label: "Honeycomb", swatch: ["oklch(0.56 0.17 70)", "oklch(0.9 0.06 45)"], hasBackground: true },
  { value: "galaxy", label: "Galaxy", swatch: ["oklch(0.56 0.17 260)", "oklch(0.9 0.06 220)"], hasBackground: true },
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
