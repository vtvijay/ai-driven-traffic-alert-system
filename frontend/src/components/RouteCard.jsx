import { AlertTriangle, Clock3, MapPinned, Route } from "lucide-react";
import CongestionBadge from "./CongestionBadge";

function formatSpeed(value) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(2) : "—";
}

function RouteCard({ route, recommended, isDark }) {
  const freeways =
    Array.isArray(route.freeways) && route.freeways.length
      ? route.freeways.join(" · ")
      : "Not identified";

  return (
    <article
      className={`rounded-2xl border p-5 transition-colors duration-300 ${
        recommended
          ? isDark
            ? "border-cyan-400/30 bg-cyan-400/[0.055]"
            : "border-cyan-200 bg-cyan-50/70"
          : isDark
            ? "border-white/10 bg-white/[0.025]"
            : "border-slate-200 bg-slate-50"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black tracking-[0.16em] text-cyan-500">
              ROUTE {route.route}
            </span>

            {recommended && (
              <span
                className={`rounded-full px-2 py-1 text-[10px] font-black ${
                  isDark
                    ? "bg-emerald-400/10 text-emerald-300"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                RECOMMENDED
              </span>
            )}
          </div>

          <h3 className={`mt-2 text-lg font-black ${isDark ? "text-white" : "text-slate-900"}`}>
            Freeways {freeways}
          </h3>
        </div>

        <div className="text-left sm:text-right">
          <span className={`text-[10px] uppercase tracking-wider ${isDark ? "text-slate-500" : "text-slate-500"}`}>
            AI route score
          </span>
          <strong className={`mt-1 block text-xl ${isDark ? "text-white" : "text-slate-900"}`}>
            {route.score ?? "—"}
          </strong>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat icon={<Clock3 size={15} />} label="Travel time" value={`${route.duration_min ?? "—"} min`} isDark={isDark} />
        <Stat icon={<MapPinned size={15} />} label="Distance" value={`${route.distance_km ?? "—"} km`} isDark={isDark} />
        <Stat icon={<AlertTriangle size={15} />} label="Incidents" value={route.incident_count ?? 0} isDark={isDark} />
      </div>

      <div className="mt-5 overflow-x-auto">
        <div className="grid min-w-[720px] grid-cols-4 gap-3">
          <TrafficState label="Now" speed={route.current_speed} congestion={route.current_congestion} isDark={isDark} />
          <TrafficState label="+15 min" speed={route.predicted_speed?.["15min"]} congestion={route.predicted_congestion?.["15min"]} isDark={isDark} />
          <TrafficState label="+30 min" speed={route.predicted_speed?.["30min"]} congestion={route.predicted_congestion?.["30min"]} isDark={isDark} />
          <TrafficState label="+60 min" speed={route.predicted_speed?.["60min"]} congestion={route.predicted_congestion?.["60min"]} isDark={isDark} />
        </div>
      </div>

      <div
        className={`mt-5 flex flex-wrap items-center gap-3 border-t pt-4 text-xs ${
          isDark ? "border-white/10 text-slate-400" : "border-slate-200 text-slate-600"
        }`}
      >
        <Route size={15} />
        <span>{route.station_count ?? 0} PeMS stations analyzed</span>
      </div>
    </article>
  );
}

function Stat({ icon, label, value, isDark }) {
  return (
    <div className={`rounded-xl border p-3 ${isDark ? "border-white/10 bg-[#091522]" : "border-slate-200 bg-white"}`}>
      <div className={`flex items-center gap-2 ${isDark ? "text-slate-500" : "text-slate-500"}`}>
        {icon}
        <span className="text-[10px]">{label}</span>
      </div>
      <strong className={`mt-2 block text-sm ${isDark ? "text-white" : "text-slate-900"}`}>
        {value}
      </strong>
    </div>
  );
}

function TrafficState({ label, speed, congestion, isDark }) {
  return (
    <div className={`rounded-xl border p-4 ${isDark ? "border-white/10 bg-[#091522]" : "border-slate-200 bg-white"}`}>
      <span className="text-[10px] font-black tracking-[0.12em] text-slate-500">
        {label.toUpperCase()}
      </span>
      <strong className={`mt-2 block text-xl ${isDark ? "text-white" : "text-slate-900"}`}>
        {formatSpeed(speed)}
        <small className="ml-1 text-[10px] font-medium text-slate-500">speed</small>
      </strong>
      <div className="mt-3">
        <CongestionBadge level={congestion} isDark={isDark} />
      </div>
    </div>
  );
}

export default RouteCard;
