import { Route } from "lucide-react";
import RouteCard from "./RouteCard";

function RouteComparison({ routes, recommendedRouteNumber, isDark }) {
  if (!routes.length) {
    return null;
  }

  return (
    <section
      className={`rounded-2xl border p-5 transition-colors duration-300 ${
        isDark ? "border-white/10 bg-[#0d1928]" : "border-slate-200 bg-white shadow-sm"
      }`}
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-black tracking-[0.18em] text-cyan-500">
            ROUTE INTELLIGENCE
          </p>
          <h2 className={`mt-1 text-xl font-black ${isDark ? "text-white" : "text-slate-900"}`}>
            Route comparison
          </h2>
          <p className={`mt-2 text-sm ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            Compare current traffic, future conditions, incidents, distance,
            travel time, and AI score.
          </p>
        </div>

        <Route className="text-cyan-500" size={22} />
      </div>

      <div className="grid gap-4">
        {routes.map((route) => (
          <RouteCard
            key={route.route}
            route={route}
            recommended={route.route === recommendedRouteNumber}
            isDark={isDark}
          />
        ))}
      </div>
    </section>
  );
}

export default RouteComparison;
