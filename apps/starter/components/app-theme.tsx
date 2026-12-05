"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Laptop, Moon, Sun } from "lucide-react";
import { appThemePreferenceKey } from "../lib/app-theme-preference";
type Theme = "system" | "light" | "dark";
const themeChoices = [{ value: "system", label: "System", icon: Laptop }, { value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon }] as const;
let fallback: Theme = "system";
function snapshot(): Theme {
  try {
    const value = localStorage.getItem(appThemePreferenceKey);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return fallback;
  }
}
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("vibescroll-theme", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("vibescroll-theme", listener);
  };
}
export function AppTheme({ control = false }: { control?: boolean }) {
  const theme = useSyncExternalStore(
    subscribe,
    snapshot,
    () => "system" as Theme,
  );
  useEffect(() => {
    if (control) return;
    const root = document.documentElement;
    const previous = root.dataset.appTheme;
    const previousScheme = root.style.colorScheme;
    const device = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved =
        theme === "system" ? (device.matches ? "dark" : "light") : theme;
      root.dataset.appTheme = resolved;
      root.style.colorScheme = resolved;
    };
    apply();
    device.addEventListener("change", apply);
    return () => {
      device.removeEventListener("change", apply);
      if (previous) root.dataset.appTheme = previous;
      else delete root.dataset.appTheme;
      root.style.colorScheme = previousScheme;
    };
  }, [theme, control]);
  if (!control) return null;
  return (
    <fieldset className="atlas-theme">
      <legend className="sr-only">Color theme</legend>
      {themeChoices.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => {
            fallback = value;
            try {
            localStorage.setItem(appThemePreferenceKey, value);
            } catch {
              /* Page-only preference. */
            }
            window.dispatchEvent(new Event("vibescroll-theme"));
          }}
        >
          <Icon size={15} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </fieldset>
  );
}
