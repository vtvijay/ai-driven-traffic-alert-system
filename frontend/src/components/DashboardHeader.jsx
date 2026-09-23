import { LogOut, Navigation, RadioTower } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

function DashboardHeader({ user, onLogout, routeData, isDark, onToggleTheme }) {
  const routeCount = routeData?.analyzed_route_count ?? 0;

  return (
    <header
      className={`border-b transition-colors duration-300 ${
        isDark
          ? "border-white/10 bg-[#091522]"
          : "border-slate-200 bg-white shadow-sm"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-500">
            <Navigation size={22} />
          </div>

          <div>
            <h1 className={`text-lg font-black ${isDark ? "text-white" : "text-slate-900"}`}>
              TrafficAI
            </h1>
            <p className={`text-xs ${isDark ? "text-slate-500" : "text-slate-500"}`}>
              AI-Driven Traffic Alert System
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold ${
              isDark
                ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            <RadioTower size={14} />
            System Active
          </div>

          {routeData && (
            <div
              className={`rounded-full border px-3 py-2 text-xs ${
                isDark
                  ? "border-white/10 bg-white/[0.035] text-slate-400"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {routeCount} route{routeCount === 1 ? "" : "s"} analyzed
            </div>
          )}

          <div className="hidden text-right sm:block">
            <strong className={`block text-xs ${isDark ? "text-white" : "text-slate-900"}`}>
              {user?.name || "Traffic User"}
            </strong>
            <span className={`text-[11px] ${isDark ? "text-slate-500" : "text-slate-500"}`}>
              Predictive mobility dashboard
            </span>
          </div>

          <ThemeToggle isDark={isDark} onToggleTheme={onToggleTheme} />

          <button
            type="button"
            onClick={onLogout}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              isDark
                ? "border-white/10 bg-white/[0.035] text-slate-300 hover:bg-white/[0.07] hover:text-white"
                : "border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-950"
            }`}
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

export default DashboardHeader;
