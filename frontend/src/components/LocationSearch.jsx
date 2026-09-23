import { useState } from "react";
import { ChevronDown, MapPin, Navigation } from "lucide-react";

const LOCATIONS = [
  { id: "san-francisco", name: "San Francisco, CA", latitude: 37.7749, longitude: -122.4194 },
  { id: "oakland", name: "Oakland, CA", latitude: 37.8044, longitude: -122.2712 },
  { id: "berkeley", name: "Berkeley, CA", latitude: 37.8715, longitude: -122.273 },
  { id: "fremont", name: "Fremont, CA", latitude: 37.5485, longitude: -121.9886 },
  { id: "san-mateo", name: "San Mateo, CA", latitude: 37.563, longitude: -122.3255 },
  { id: "palo-alto", name: "Palo Alto, CA", latitude: 37.4419, longitude: -122.143 },
  { id: "san-jose", name: "San Jose, CA", latitude: 37.3382, longitude: -121.8863 },
  { id: "san-rafael", name: "San Rafael, CA", latitude: 37.9735, longitude: -122.5311 },
  { id: "vallejo", name: "Vallejo, CA", latitude: 38.1041, longitude: -122.2566 },
  { id: "napa", name: "Napa, CA", latitude: 38.2975, longitude: -122.2869 },
  { id: "santa-rosa", name: "Santa Rosa, CA", latitude: 38.4404, longitude: -122.7141 },
];

function LocationSearch({
  label,
  value,
  onSelect,
  iconType = "origin",
  isDark = true,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = iconType === "destination" ? Navigation : MapPin;

  return (
    <div className="relative min-w-0">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            iconType === "destination"
              ? "bg-violet-500/10 text-violet-500"
              : "bg-cyan-400/10 text-cyan-500"
          }`}
        >
          <Icon size={18} />
        </div>

        <div className="min-w-0 flex-1">
          <span className={`mb-1 block text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            {label}
          </span>

          <button
            type="button"
            onClick={() => setIsOpen((current) => !current)}
            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
              isDark
                ? "border-white/10 bg-[#091522] text-white hover:bg-white/[0.05]"
                : "border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span
              className={`truncate text-sm ${
                value ? "" : isDark ? "text-slate-500" : "text-slate-400"
              }`}
            >
              {value?.name || `Select ${label.toLowerCase()}`}
            </span>

            <ChevronDown
              size={16}
              className={`shrink-0 transition-transform ${
                isOpen ? "rotate-180" : ""
              } ${isDark ? "text-slate-400" : "text-slate-500"}`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          className={`absolute left-[52px] right-0 top-[68px] z-[1200] max-h-72 overflow-y-auto rounded-xl border shadow-2xl ${
            isDark
              ? "border-white/10 bg-[#0d1928]"
              : "border-slate-200 bg-white"
          }`}
        >
          {LOCATIONS.map((location) => (
            <button
              key={location.id}
              type="button"
              onClick={() => {
                onSelect(location);
                setIsOpen(false);
              }}
              className={`flex w-full items-center gap-3 border-b px-4 py-3 text-left text-sm transition last:border-b-0 ${
                isDark
                  ? "border-white/5 text-slate-200 hover:bg-white/[0.05]"
                  : "border-slate-100 text-slate-800 hover:bg-slate-50"
              }`}
            >
              <Icon
                size={15}
                className={
                  iconType === "destination"
                    ? "shrink-0 text-violet-500"
                    : "shrink-0 text-cyan-500"
                }
              />
              <span>{location.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default LocationSearch;
