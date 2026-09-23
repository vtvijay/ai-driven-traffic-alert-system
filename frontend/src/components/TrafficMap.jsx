import { useEffect, useMemo, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

const ROUTE_STYLES = [
  { color: "#22d3ee", dashArray: undefined },
  { color: "#8b5cf6", dashArray: "10 8" },
  { color: "#f59e0b", dashArray: "4 8" },
];

function MapViewport({ origin, destination, routes }) {
  const map = useMap();

  useEffect(() => {
    const points = [];

    if (origin) points.push([Number(origin.latitude), Number(origin.longitude)]);
    if (destination) points.push([Number(destination.latitude), Number(destination.longitude)]);

    routes.forEach((route) => {
      route?.geometry?.coordinates?.forEach(([lon, lat]) => {
        points.push([lat, lon]);
      });
    });

    if (points.length >= 2) {
      map.fitBounds(points, { padding: [35, 35] });
    }
  }, [map, origin, destination, routes]);

  return null;
}

function TrafficMap({ origin, destination, routes, recommendedRouteNumber, isDark }) {
  const [selectedRouteNumber, setSelectedRouteNumber] = useState(null);

  useEffect(() => {
    if (recommendedRouteNumber) {
      setSelectedRouteNumber(recommendedRouteNumber);
      return;
    }

    if (routes.length > 0) {
      setSelectedRouteNumber(routes[0].route);
      return;
    }

    setSelectedRouteNumber(null);
  }, [recommendedRouteNumber, routes]);

  const routeLines = useMemo(
    () =>
      routes
        .map((route, index) => ({
          route,
          index,
          positions: route?.geometry?.coordinates?.map(([lon, lat]) => [lat, lon]) ?? [],
        }))
        .filter((item) => item.positions.length > 1),
    [routes],
  );

  const selectedRoute = routes.find((route) => route.route === selectedRouteNumber) ?? null;

  return (
    <section
      className={`overflow-hidden rounded-2xl border transition-colors duration-300 ${
        isDark ? "border-white/10 bg-[#0d1928]" : "border-slate-200 bg-white shadow-sm"
      }`}
    >
      <div
        className={`flex flex-col gap-4 border-b p-5 lg:flex-row lg:items-center lg:justify-between ${
          isDark ? "border-white/10" : "border-slate-200"
        }`}
      >
        <div>
          <p className="text-[10px] font-black tracking-[0.18em] text-cyan-500">ROUTE OVERVIEW</p>
          <h2 className={`mt-1 text-lg font-black ${isDark ? "text-white" : "text-slate-900"}`}>
            {origin?.name || "Origin"} → {destination?.name || "Destination"}
          </h2>

          {selectedRoute && (
            <p className={`mt-2 text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Viewing Route {selectedRoute.route}
              {selectedRoute.route === recommendedRouteNumber ? " · AI recommended" : ""}
              {" · "}{selectedRoute.distance_km ?? "—"} km
              {" · "}{selectedRoute.duration_min ?? "—"} min
              {" · "}Score {selectedRoute.score ?? "—"}
            </p>
          )}
        </div>

        {routes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {routes.map((route, index) => {
              const style = ROUTE_STYLES[index] || ROUTE_STYLES[0];
              const selected = route.route === selectedRouteNumber;
              const recommended = route.route === recommendedRouteNumber;

              return (
                <button
                  key={route.route}
                  type="button"
                  onClick={() => setSelectedRouteNumber(route.route)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    isDark
                      ? selected
                        ? "border-white/20 bg-white/[0.08] text-white"
                        : "border-white/10 bg-white/[0.025] text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                      : selected
                        ? "border-cyan-300 bg-cyan-50 text-slate-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                  aria-pressed={selected}
                  title={`Show Route ${route.route}`}
                >
                  <i className="h-1 w-7 rounded-full" style={{ backgroundColor: style.color }} />
                  <span>Route {route.route}</span>
                  {recommended && <span className="text-amber-500" aria-label="Recommended route">★</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <MapContainer center={[37.65, -122.2]} zoom={9} scrollWheelZoom className="h-[520px] w-full">
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapViewport origin={origin} destination={destination} routes={routes} />

        {routeLines.map(({ route, positions, index }) => {
          const recommended = route.route === recommendedRouteNumber;
          const selected = route.route === selectedRouteNumber;
          const style = ROUTE_STYLES[index] || ROUTE_STYLES[0];

          return (
            <Polyline
              key={route.route}
              positions={positions}
              eventHandlers={{ click: () => setSelectedRouteNumber(route.route) }}
              pathOptions={{
                color: style.color,
                weight: selected ? 9 : recommended ? 7 : 4,
                opacity: selected ? 1 : recommended ? 0.9 : 0.45,
                dashArray: selected || recommended ? undefined : style.dashArray,
              }}
            >
              <Popup>
                <div className="min-w-[150px]">
                  <strong>Route {route.route}{recommended ? " ★" : ""}</strong>
                  <br />
                  {route.distance_km ?? "—"} km · {route.duration_min ?? "—"} min
                  <br />
                  Score: {route.score ?? "N/A"}
                  <br />
                  Current: {route.current_congestion ?? "Unknown"}
                </div>
              </Popup>
            </Polyline>
          );
        })}

        {origin && (
          <CircleMarker
            center={[Number(origin.latitude), Number(origin.longitude)]}
            radius={9}
            pathOptions={{ color: "#0891b2", fillColor: "#22d3ee", fillOpacity: 1, weight: 3 }}
          >
            <Popup><strong>Origin</strong><br />{origin.name}</Popup>
          </CircleMarker>
        )}

        {destination && (
          <CircleMarker
            center={[Number(destination.latitude), Number(destination.longitude)]}
            radius={9}
            pathOptions={{ color: "#7c3aed", fillColor: "#8b5cf6", fillOpacity: 1, weight: 3 }}
          >
            <Popup><strong>Destination</strong><br />{destination.name}</Popup>
          </CircleMarker>
        )}
      </MapContainer>
    </section>
  );
}

export default TrafficMap;
