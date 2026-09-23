import { CheckCircle2, ChevronRight, Sparkles, XCircle } from "lucide-react";
import CongestionBadge from "./CongestionBadge";

function RecommendationPanel({ routeData, recommendedRouteNumber, isDark }) {
  const recommended = routeData?.route_recommendation?.recommended_route ?? null;
  const explanation = routeData?.explanation ?? null;
  const recommendedExplanation = explanation?.recommended_route ?? null;
  const alternativeExplanations = Array.isArray(explanation?.alternatives)
    ? explanation.alternatives
    : [];

  if (!recommended) {
    return null;
  }

  const reasons = Array.isArray(recommendedExplanation?.reasons)
    ? recommendedExplanation.reasons
    : [];

  const fallbackMessage =
    routeData?.route_recommendation?.message ||
    `Route ${recommendedRouteNumber} has the lowest overall route score.`;

  return (
    <section
      className={`rounded-2xl border p-5 transition-colors duration-300 ${
        isDark
          ? "border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.08] to-blue-500/[0.03]"
          : "border-cyan-200 bg-gradient-to-br from-cyan-50 to-blue-50"
      }`}
    >
      <div className="grid gap-5 lg:grid-cols-[auto_1fr_auto] lg:items-start">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-500">
          <Sparkles size={22} />
        </div>

        <div>
          <p className="text-[10px] font-black tracking-[0.18em] text-cyan-500">
            AI RECOMMENDATION
          </p>

          <h2 className={`mt-2 text-2xl font-black ${isDark ? "text-white" : "text-slate-900"}`}>
            Route {recommendedRouteNumber} is recommended
          </h2>

          {reasons.length > 0 ? (
            <div className="mt-4 space-y-3">
              {reasons.map((reason, index) => (
                <div key={`${recommendedRouteNumber}-reason-${index}`} className="flex items-start gap-3">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-cyan-500" />
                  <p className={`text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                    {reason}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className={`mt-3 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
              {fallbackMessage}
            </p>
          )}

          <div
            className={`mt-5 flex flex-wrap items-center gap-3 border-t pt-4 text-xs ${
              isDark ? "border-white/10 text-slate-400" : "border-cyan-200 text-slate-600"
            }`}
          >
            <span>Current condition:</span>
            <CongestionBadge level={recommended.current_congestion} isDark={isDark} />
            <span className="hidden sm:inline">·</span>
            <span>Predicted route condition:</span>
            <CongestionBadge
              level={recommended.predicted_congestion?.["60min"] ?? recommended.current_congestion}
              isDark={isDark}
            />
          </div>
        </div>

        <div
          className={`rounded-2xl border px-5 py-4 text-left lg:min-w-[150px] lg:text-right ${
            isDark ? "border-white/10 bg-[#091522]/80" : "border-cyan-200 bg-white/80"
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider text-slate-500">Lowest score</span>
          <strong className={`mt-1 block text-3xl font-black ${isDark ? "text-cyan-300" : "text-cyan-700"}`}>
            {recommended.score ?? "—"}
          </strong>
          <span className="text-[11px] text-slate-500">Lower is better</span>
        </div>
      </div>

      {alternativeExplanations.length > 0 && (
        <div className={`mt-6 border-t pt-5 ${isDark ? "border-white/10" : "border-cyan-200"}`}>
          <div>
            <p className="text-[10px] font-black tracking-[0.16em] text-slate-500">WHY NOT THE ALTERNATIVES?</p>
            <p className={`mt-1 text-sm ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              The system also compares why the other eligible routes were not selected.
            </p>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {alternativeExplanations.map((alternative) => {
              const alternativeRoute = routeData?.routes?.find((route) => route.route === alternative.route);
              const altReasons = Array.isArray(alternative?.reasons) ? alternative.reasons : [];

              return (
                <article
                  key={alternative.route}
                  className={`rounded-2xl border p-4 ${
                    isDark ? "border-white/10 bg-[#091522]/70" : "border-slate-200 bg-white/80"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${isDark ? "bg-rose-400/[0.08] text-rose-300" : "bg-rose-50 text-rose-600"}`}>
                        <XCircle size={16} />
                      </div>

                      <div>
                        <p className="text-[10px] font-black tracking-[0.14em] text-slate-500">ALTERNATIVE</p>
                        <h3 className={`text-sm font-black ${isDark ? "text-white" : "text-slate-900"}`}>
                          Route {alternative.route}
                        </h3>
                      </div>
                    </div>

                    {alternativeRoute && (
                      <div className="text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-slate-500">Route score</span>
                        <strong className={`text-sm ${isDark ? "text-white" : "text-slate-900"}`}>
                          {alternativeRoute.score ?? "—"}
                        </strong>
                      </div>
                    )}
                  </div>

                  {altReasons.length > 0 ? (
                    <div className="mt-4 space-y-2.5">
                      {altReasons.map((reason, index) => (
                        <div key={`alternative-${alternative.route}-reason-${index}`} className="flex items-start gap-2.5">
                          <ChevronRight size={15} className="mt-0.5 shrink-0 text-slate-500" />
                          <p className={`text-xs leading-5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            {reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-xs leading-5 text-slate-500">
                      This route received a higher overall route score than the recommended route.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default RecommendationPanel;
