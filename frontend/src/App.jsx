import { useEffect, useMemo, useState } from "react";
import AuthScreen from "./components/AuthScreen";
import DashboardHeader from "./components/DashboardHeader";
import RouteSelector from "./components/RouteSelector";
import TrafficMap from "./components/TrafficMap";
import RecommendationPanel from "./components/RecommendationPanel";
import RouteComparison from "./components/RouteComparison";
import TrafficAlerts from "./components/TrafficAlerts";

function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("traffic_theme") === "light" ? "light" : "dark";
  });

  const isDark = theme === "dark";

  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem("traffic_auth_token");

    return token
      ? {
          token,
          user: null,
        }
      : null;
  });

  const [isAuthChecking, setIsAuthChecking] = useState(() =>
    Boolean(localStorage.getItem("traffic_auth_token")),
  );

  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [routeData, setRouteData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    localStorage.setItem("traffic_theme", theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  /* =========================
     VERIFY SAVED LOGIN SESSION
  ========================= */

  useEffect(() => {
    const token = localStorage.getItem("traffic_auth_token");

    if (!token) {
      setIsAuthChecking(false);
      return;
    }

    const controller = new AbortController();

    const verifySession = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/auth/me", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          localStorage.removeItem("traffic_auth_token");
          setAuth(null);
          return;
        }

        const user = data?.user ?? data?.data?.user ?? null;

        if (!user) {
          localStorage.removeItem("traffic_auth_token");
          setAuth(null);
          return;
        }

        setAuth({
          token,
          user,
        });
      } catch (error) {
        if (error.name === "AbortError") {
          return;
        }

        console.error("Session verification failed:", error);
        localStorage.removeItem("traffic_auth_token");
        setAuth(null);
      } finally {
        if (!controller.signal.aborted) {
          setIsAuthChecking(false);
        }
      }
    };

    verifySession();

    return () => {
      controller.abort();
    };
  }, []);

  const routes = useMemo(
    () => (Array.isArray(routeData?.routes) ? routeData.routes : []),
    [routeData],
  );

  const recommendedRouteNumber =
    routeData?.route_recommendation?.recommended_route?.route ?? null;

  const handleAuthenticated = (authData) => {
    setAuth({
      token: authData.token,
      user: authData.user,
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("traffic_auth_token");

    setAuth(null);
    setOrigin(null);
    setDestination(null);
    setRouteData(null);
    setApiError("");
  };

  const predictRoute = async () => {
    if (!origin || !destination) {
      setApiError("Please select both origin and destination.");
      return;
    }

    if (origin.id === destination.id) {
      setApiError("Origin and destination must be different.");
      return;
    }

    try {
      setIsLoading(true);
      setApiError("");

      const response = await fetch("http://localhost:5000/api/routing/route", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          originLat: Number(origin.latitude),
          originLon: Number(origin.longitude),
          destLat: Number(destination.latitude),
          destLon: Number(destination.longitude),
          predictionTime: "2025-03-17 08:00:00",
        }),
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("traffic_auth_token");
        setAuth(null);
        throw new Error("Your session has expired. Please login again.");
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            `Route prediction failed with status ${response.status}.`,
        );
      }

      setRouteData(data);
    } catch (error) {
      console.error(error);
      setRouteData(null);
      setApiError(error.message || "Unable to predict this route.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthChecking) {
    return (
      <div
        className={`flex min-h-screen items-center justify-center transition-colors duration-300 ${
          isDark ? "bg-[#07111f] text-slate-100" : "bg-slate-100 text-slate-900"
        }`}
      >
        <div className="text-center">
          <div
            className={`mx-auto h-10 w-10 animate-spin rounded-full border-2 border-t-cyan-400 ${
              isDark ? "border-white/10" : "border-slate-300"
            }`}
          />

          <p className={`mt-4 text-sm font-bold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
            Verifying your session...
          </p>

          <p className={`mt-1 text-xs ${isDark ? "text-slate-500" : "text-slate-500"}`}>
            Connecting to TrafficAI
          </p>
        </div>
      </div>
    );
  }

  if (!auth) {
    return (
      <AuthScreen
        onAuthenticated={handleAuthenticated}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? "bg-[#07111f] text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      <DashboardHeader
        user={auth.user}
        onLogout={handleLogout}
        routeData={routeData}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
        <RouteSelector
          origin={origin}
          destination={destination}
          onOriginChange={(location) => {
            setOrigin(location);
            setRouteData(null);
            setApiError("");
          }}
          onDestinationChange={(location) => {
            setDestination(location);
            setRouteData(null);
            setApiError("");
          }}
          onPredict={predictRoute}
          isLoading={isLoading}
          isDark={isDark}
        />

        {apiError && (
          <div
            className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${
              isDark
                ? "border-rose-400/20 bg-rose-400/[0.07] text-rose-300"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {apiError}
          </div>
        )}

        <section className="mt-6">
          <TrafficMap
            origin={origin}
            destination={destination}
            routes={routes}
            recommendedRouteNumber={recommendedRouteNumber}
            isDark={isDark}
          />
        </section>

        {!routeData && (
          <section
            className={`mt-6 rounded-2xl border p-8 text-center transition-colors duration-300 ${
              isDark
                ? "border-white/10 bg-[#0d1928]"
                : "border-slate-200 bg-white shadow-sm"
            }`}
          >
            <p className="text-xs font-black tracking-[0.16em] text-cyan-500">
              READY FOR PREDICTION
            </p>

            <h2 className={`mt-3 text-2xl font-black ${isDark ? "text-white" : "text-slate-900"}`}>
              Choose an origin and destination
            </h2>

            <p className={`mx-auto mt-3 max-w-2xl text-sm leading-6 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              The system will compare up to three routes using current replay
              traffic, 15/30/60-minute ML predictions, route incidents, and the
              AI route score.
            </p>
          </section>
        )}

        {routeData && (
          <>
            <section className="mt-6">
              <RecommendationPanel
                routeData={routeData}
                recommendedRouteNumber={recommendedRouteNumber}
                isDark={isDark}
              />
            </section>

            <section className="mt-6">
              <RouteComparison
                routes={routes}
                recommendedRouteNumber={recommendedRouteNumber}
                isDark={isDark}
              />
            </section>

            <section className="mt-6 pb-10">
              <TrafficAlerts alertsData={routeData.alerts} isDark={isDark} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
