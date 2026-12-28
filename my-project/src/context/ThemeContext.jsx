import { createContext, useState, useEffect, useContext, useMemo, useCallback } from "react";

const ThemeContext = createContext(null);

function readInitialTheme() {
  if (typeof window === "undefined") return true;
  try {
    const saved = window.localStorage.getItem("theme");
    if (saved === "light") return false;
    if (saved === "dark") return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(readInitialTheme);

  useEffect(() => {
    try {
      window.localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    document.body.classList.toggle("light-mode", !isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      isDark,
      toggleTheme,
      bg: isDark ? "#050508" : "#ffffff",
      bg2: isDark ? "#0A0A0E" : "#f8f9fa",
      bg3: isDark ? "#1a1a23" : "#f0f1f3",
      text: isDark ? "#ffffff" : "#0c1445",
      textMuted: isDark ? "#94a3b8" : "#475569",
      textSub: isDark ? "#64748b" : "#64748b",
      border: isDark ? "rgba(200,16,46,0.22)" : "rgba(200,16,46,0.18)",
      borderLight: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)",
      red: "#C8102E",
      red2: "#E8192E",
      redSoft: isDark ? "rgba(200,16,46,0.12)" : "rgba(200,16,46,0.08)",
      sky: "#0ea5e9",
      skySoft: isDark ? "rgba(14,165,233,0.12)" : "rgba(14,165,233,0.08)",
      shadow: isDark
        ? "0 10px 30px rgba(0,0,0,0.35)"
        : "0 8px 24px rgba(14,30,90,0.08)",
      shadowLg: isDark
        ? "0 20px 60px rgba(0,0,0,0.45)"
        : "0 16px 48px rgba(14,30,90,0.12)",
    }),
    [isDark, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
};
