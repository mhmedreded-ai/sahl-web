import { useCallback, useEffect, useState } from "react";

export const THEME_STORAGE_KEY = "sahl_theme";
export type ThemeMode = "light" | "dark";

const THEME_EVENT = "sahl-theme-change";

// تطبيق كلاس dark على عنصر html وضبط color-scheme لعناصر المتصفح الأصلية.
export function applyTheme(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

// إدارة الوضع الفاتح والداكن مع الحفظ داخل localStorage والمزامنة بين المكونات والتبويبات.
export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>("light");

  useEffect(() => {
    const initial = readStoredTheme();
    setThemeState(initial);
    applyTheme(initial);

    const onCustomChange = (event: Event) => {
      const next = (event as CustomEvent<ThemeMode>).detail;
      if (next === "light" || next === "dark") {
        setThemeState(next);
        applyTheme(next);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        const next: ThemeMode = event.newValue === "dark" ? "dark" : "light";
        setThemeState(next);
        applyTheme(next);
      }
    };

    window.addEventListener(THEME_EVENT, onCustomChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, onCustomChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: next }));
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  return {
    theme,
    isDark: theme === "dark",
    setTheme,
    toggleTheme,
  };
}
