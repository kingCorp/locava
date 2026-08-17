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
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-app-line bg-surface px-2.5 text-[11px] font-extrabold text-ink shadow-card transition hover:border-emerald-400 hover:bg-surface-soft max-[620px]:w-10 max-[620px]:px-0 ${className}`.trim()}
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle light and dark mode"
      title="Toggle light and dark mode"
    >
      <span className="grid w-[18px] place-items-center text-[17px] leading-none dark:hidden" aria-hidden="true">☾</span>
      <span className="hidden w-[18px] place-items-center text-[17px] leading-none dark:grid" aria-hidden="true">☀</span>
      <span className="dark:hidden max-[620px]:hidden">Dark</span>
      <span className="hidden dark:inline max-[620px]:dark:hidden">Light</span>
    </button>
  );
}
