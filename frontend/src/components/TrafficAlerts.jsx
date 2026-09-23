import { BellRing, CheckCircle2, TriangleAlert } from "lucide-react";

function getAlertText(alert, index) {
  if (typeof alert === "string") {
    return alert;
  }

  return alert?.message || alert?.title || alert?.description || `Traffic alert ${index + 1}`;
}

function TrafficAlerts({ alertsData, isDark }) {
  const alerts = Array.isArray(alertsData?.alerts) ? alertsData.alerts : [];

  return (
    <section
      className={`rounded-2xl border p-5 transition-colors duration-300 ${
        isDark ? "border-white/10 bg-[#0d1928]" : "border-slate-200 bg-white shadow-sm"
      }`}
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-black tracking-[0.18em] text-cyan-500">TRAFFIC ALERTS</p>
          <h2 className={`mt-1 text-xl font-black ${isDark ? "text-white" : "text-slate-900"}`}>
            Route warnings
          </h2>
        </div>

        <BellRing size={22} className="text-cyan-500" />
      </div>

      {alerts.length === 0 ? (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            isDark
              ? "border-emerald-400/15 bg-emerald-400/[0.06]"
              : "border-emerald-200 bg-emerald-50"
          }`}
        >
          <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={19} />
          <div>
            <strong className={`text-sm ${isDark ? "text-emerald-300" : "text-emerald-700"}`}>
              No active route alerts
            </strong>
            <p className={`mt-1 text-xs leading-5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              No alert conditions were generated for the currently analyzed routes.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-3">
          {alerts.map((alert, index) => (
            <div
              key={alert?.id ?? `${index}-${getAlertText(alert, index)}`}
              className={`flex items-start gap-3 rounded-2xl border p-4 ${
                isDark
                  ? "border-amber-400/15 bg-amber-400/[0.055]"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <TriangleAlert className="mt-0.5 shrink-0 text-amber-500" size={19} />
              <div>
                <strong className={`text-sm ${isDark ? "text-amber-200" : "text-amber-800"}`}>
                  {alert?.type ? String(alert.type).replaceAll("_", " ") : "Traffic warning"}
                </strong>
                <p className={`mt-1 text-xs leading-5 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  {getAlertText(alert, index)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default TrafficAlerts;
