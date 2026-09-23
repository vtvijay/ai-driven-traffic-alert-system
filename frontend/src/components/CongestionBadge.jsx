const LEVELS = {
  free_flow: {
    label: "Free Flow",
    dot: "bg-slate-400",
    dark: "border-slate-300/20 bg-slate-100/[0.06] text-slate-200",
    light: "border-slate-300 bg-slate-100 text-slate-700",
  },
  normal: {
    label: "Normal",
    dot: "bg-emerald-400",
    dark: "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
    light: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  moderate: {
    label: "Moderate",
    dot: "bg-yellow-400",
    dark: "border-yellow-400/20 bg-yellow-400/[0.08] text-yellow-300",
    light: "border-yellow-200 bg-yellow-50 text-yellow-700",
  },
  congested: {
    label: "Congested",
    dot: "bg-orange-400",
    dark: "border-orange-400/20 bg-orange-400/[0.08] text-orange-300",
    light: "border-orange-200 bg-orange-50 text-orange-700",
  },
  heavy: {
    label: "Heavy",
    dot: "bg-rose-500",
    dark: "border-rose-500/20 bg-rose-500/[0.08] text-rose-300",
    light: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

function CongestionBadge({ level, isDark = true }) {
  const normalized = String(level || "").toLowerCase();
  const config = LEVELS[normalized] || {
    label: "Unknown",
    dot: "bg-slate-500",
    dark: "border-white/10 bg-white/[0.04] text-slate-400",
    light: "border-slate-200 bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
        isDark ? config.dark : config.light
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export default CongestionBadge;
