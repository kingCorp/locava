"use client";

type Theme = "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  localStorage.setItem("locava-theme", theme);
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  function toggleTheme() {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
  }

  return (
    <button className={`theme-toggle ${className}`.trim()} type="button" onClick={toggleTheme} aria-label="Toggle light and dark mode" title="Toggle light and dark mode">
      <span className="theme-toggle-icon theme-icon-moon" aria-hidden="true">☾</span>
      <span className="theme-toggle-icon theme-icon-sun" aria-hidden="true">☀</span>
      <span className="theme-toggle-label theme-label-dark">Dark</span>
      <span className="theme-toggle-label theme-label-light">Light</span>
    </button>
  );
}
