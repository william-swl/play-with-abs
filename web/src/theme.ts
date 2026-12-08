export type Mode = "dark" | "light";

export function initTheme(): Mode {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem("mode");
  } catch {
    // Storage can be unavailable while the site is still usable.
  }
  const system = matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
  const mode = stored === "light" || stored === "dark" ? stored : system;
  document.documentElement.dataset.mode = mode;
  return mode;
}

export function setTheme(mode: Mode) {
  document.documentElement.dataset.mode = mode;
  try {
    localStorage.setItem("mode", mode);
  } catch {
    // Keep the selected theme for this visit.
  }
}
