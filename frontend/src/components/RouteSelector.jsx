import { BrainCircuit } from "lucide-react";
import LocationSearch from "./LocationSearch";

function RouteSelector({
  origin,
  destination,
  onOriginChange,
  onDestinationChange,
  onPredict,
  isLoading,
  isDark,
}) {
  const disabled = isLoading || !origin || !destination;

  return (
    <section
      className={`rounded-2xl border p-4 shadow-sm transition-colors duration-300 ${
        isDark ? "border-white/10 bg-[#0d1928]" : "border-slate-200 bg-white"
      }`}
    >
      <div className="mb-4">
        <p className="text-[10px] font-black tracking-[0.18em] text-cyan-500">
          ROUTE PREDICTION
        </p>
        <h2 className={`mt-1 text-xl font-black ${isDark ? "text-white" : "text-slate-900"}`}>
          Where are you travelling?
        </h2>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <LocationSearch
          label="Origin"
          value={origin}
          onSelect={onOriginChange}
          iconType="origin"
          isDark={isDark}
        />

        <LocationSearch
          label="Destination"
          value={destination}
          onSelect={onDestinationChange}
          iconType="destination"
          isDark={isDark}
        />

        <button
          type="button"
          onClick={onPredict}
          disabled={disabled}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 text-sm font-black text-slate-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <BrainCircuit size={17} />
          {isLoading ? "Predicting..." : "Predict"}
        </button>
      </div>
    </section>
  );
}

export default RouteSelector;
