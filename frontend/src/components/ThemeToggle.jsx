import { Moon, Sun } from "lucide-react";

function ThemeToggle({ isDark, onToggleTheme, compact = false }) {
  const Icon = isDark ? Sun : Moon;
  const label = isDark ? "Light" : "Dark";

  return (
    <button
      type="button"
      onClick={onToggleTheme}
      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
        isDark
          ? "border-white/10 bg-white/[0.035] text-slate-300 hover:bg-white/[0.07] hover:text-white"
          : "border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-950"
      }`}
      aria-label={`Switch to ${label.toLowerCase()} mode`}
      title={`Switch to ${label.toLowerCase()} mode`}
    >
      <Icon size={15} />
      {!compact && label}
    </button>
  );
}

export default ThemeToggle;
