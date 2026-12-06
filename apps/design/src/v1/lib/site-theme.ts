import { useEffect, useState } from "react";

export type SiteTheme = "system" | "light" | "dark";

const STORAGE_KEY = "meark-design-site-theme";

export function readSiteTheme(): SiteTheme {
  if (typeof window === "undefined") return "system";
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function applySiteTheme(theme: SiteTheme): void {
  if (theme === "system") {
    delete document.documentElement.dataset.theme;
    return;
  }
  document.documentElement.dataset.theme = theme;
}

export function useSiteTheme(): {
  theme: SiteTheme;
  setTheme: (theme: SiteTheme) => void;
} {
  const [theme, setTheme] = useState<SiteTheme>(readSiteTheme);

  useEffect(() => {
    applySiteTheme(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The theme still applies for the current session.
    }
  }, [theme]);

  return { theme, setTheme };
}
