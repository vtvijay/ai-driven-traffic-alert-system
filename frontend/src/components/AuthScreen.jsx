import { useState } from "react";
import {
  BrainCircuit,
  LockKeyhole,
  Mail,
  Navigation,
  User,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";

function AuthScreen({ onAuthenticated, isDark, onToggleTheme }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isRegister = mode === "register";

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsLoading(true);
      setError("");
      setMessage("");

      const endpoint = isRegister ? "register" : "login";
      const body = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(`http://localhost:5000/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      localStorage.setItem("traffic_auth_token", data.token);
      setMessage(isRegister ? "Account created successfully." : "Login successful.");

      if (typeof onAuthenticated === "function") {
        onAuthenticated({ token: data.token, user: data.user });
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const inputShell = isDark
    ? "border-white/10 bg-[#0d1928]"
    : "border-slate-200 bg-slate-50";

  return (
    <div
      className={`min-h-screen px-4 py-10 transition-colors duration-300 ${
        isDark ? "bg-[#07111f] text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      <div className="mx-auto mb-4 flex max-w-6xl justify-end">
        <ThemeToggle isDark={isDark} onToggleTheme={onToggleTheme} />
      </div>

      <div
        className={`mx-auto grid min-h-[calc(100vh-8rem)] max-w-6xl overflow-hidden rounded-3xl border shadow-2xl transition-colors duration-300 lg:grid-cols-[1.1fr_0.9fr] ${
          isDark ? "border-white/10 bg-[#0b1725]" : "border-slate-200 bg-white"
        }`}
      >
        <section
          className={`relative hidden overflow-hidden border-r p-12 lg:flex lg:flex-col lg:justify-between ${
            isDark ? "border-white/10" : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.12),transparent_30%),radial-gradient(circle_at_80%_80%,rgba(139,92,246,0.12),transparent_30%)]" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-500">
                <Navigation size={24} />
              </div>
              <div>
                <h1 className="text-xl font-black">TrafficAI</h1>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  AI-Driven Traffic Alert System
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 max-w-xl">
            <p className="text-xs font-black tracking-[0.2em] text-cyan-500">PREDICTIVE MOBILITY</p>
            <h2 className="mt-4 text-4xl font-black leading-tight">
              Smarter traffic decisions before congestion happens.
            </h2>
            <p className={`mt-5 max-w-lg text-sm leading-7 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Analyze current traffic, predict conditions 15, 30, and 60 minutes ahead,
              detect route incidents, and receive AI-driven route recommendations.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3">
            {[["Current", "Traffic"], ["15 · 30 · 60", "Predictions"], ["Live 511", "Incidents"]].map(([value, label]) => (
              <div
                key={label}
                className={`rounded-2xl border p-4 ${
                  isDark ? "border-white/10 bg-white/[0.035]" : "border-slate-200 bg-white/80"
                }`}
              >
                <strong className={`block text-sm ${isDark ? "text-cyan-300" : "text-cyan-700"}`}>{value}</strong>
                <span className="mt-1 block text-[11px] text-slate-500">{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-500">
                  <Navigation size={22} />
                </div>
                <div>
                  <h1 className="font-black">TrafficAI</h1>
                  <p className="text-xs text-slate-500">Predictive Mobility</p>
                </div>
              </div>
            </div>

            <div className="mb-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                <BrainCircuit size={21} />
              </div>
              <h2 className="mt-5 text-3xl font-black">{isRegister ? "Create account" : "Welcome back"}</h2>
              <p className={`mt-2 text-sm ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                {isRegister
                  ? "Register to access traffic predictions and route intelligence."
                  : "Sign in to access your traffic intelligence dashboard."}
              </p>
            </div>

            <div className={`mb-6 grid grid-cols-2 rounded-xl border p-1 ${isDark ? "border-white/10 bg-white/[0.035]" : "border-slate-200 bg-slate-100"}`}>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-lg px-4 py-2.5 text-sm font-bold transition ${
                  !isRegister
                    ? isDark ? "bg-cyan-400/10 text-cyan-300" : "bg-white text-cyan-700 shadow-sm"
                    : isDark ? "text-slate-500 hover:text-slate-300" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`rounded-lg px-4 py-2.5 text-sm font-bold transition ${
                  isRegister
                    ? isDark ? "bg-cyan-400/10 text-cyan-300" : "bg-white text-cyan-700 shadow-sm"
                    : isDark ? "text-slate-500 hover:text-slate-300" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <label className="block">
                  <span className={`mb-2 block text-xs font-bold ${isDark ? "text-slate-400" : "text-slate-600"}`}>Name</span>
                  <div className={`flex items-center gap-3 rounded-xl border px-4 ${inputShell}`}>
                    <User size={17} className="text-slate-500" />
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Your name"
                      required
                      className={`w-full bg-transparent py-3.5 text-sm outline-none ${isDark ? "placeholder:text-slate-600" : "placeholder:text-slate-400"}`}
                    />
                  </div>
                </label>
              )}

              <label className="block">
                <span className={`mb-2 block text-xs font-bold ${isDark ? "text-slate-400" : "text-slate-600"}`}>Email</span>
                <div className={`flex items-center gap-3 rounded-xl border px-4 ${inputShell}`}>
                  <Mail size={17} className="text-slate-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                    className={`w-full bg-transparent py-3.5 text-sm outline-none ${isDark ? "placeholder:text-slate-600" : "placeholder:text-slate-400"}`}
                  />
                </div>
              </label>

              <label className="block">
                <span className={`mb-2 block text-xs font-bold ${isDark ? "text-slate-400" : "text-slate-600"}`}>Password</span>
                <div className={`flex items-center gap-3 rounded-xl border px-4 ${inputShell}`}>
                  <LockKeyhole size={17} className="text-slate-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Minimum 8 characters"
                    required
                    minLength={8}
                    className={`w-full bg-transparent py-3.5 text-sm outline-none ${isDark ? "placeholder:text-slate-600" : "placeholder:text-slate-400"}`}
                  />
                </div>
              </label>

              {error && (
                <div className={`rounded-xl border px-4 py-3 text-xs ${isDark ? "border-rose-400/15 bg-rose-400/[0.06] text-rose-300" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
                  {error}
                </div>
              )}

              {message && (
                <div className={`rounded-xl border px-4 py-3 text-xs ${isDark ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/10 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? "Please wait..." : isRegister ? "Create Account" : "Login"}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500">
              {isRegister ? "Already have an account?" : "Don't have an account?"}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? "login" : "register")}
                className="ml-1 font-bold text-cyan-500 hover:text-cyan-400"
              >
                {isRegister ? "Login" : "Register"}
              </button>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default AuthScreen;
