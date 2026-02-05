import { useState } from "react";
import { useNavigate } from "react-router-dom";

const adminBaseUrl =
  process.env.REACT_APP_XANO_ADMIN_MODERATION_BASE_URL ||
  process.env.REACT_APP_XANO_ADMIN_BASE_URL ||
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  "";

function normalizeBase(url) {
  if (!url) return "";
  return String(url).replace(/\/$/, "");
}

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const base = normalizeBase(adminBaseUrl);
      const res = await fetch(`${base}/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: String(email || "").trim(), password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Login failed.");
      }

      const token = data?.authToken || data?.data?.authToken || data?.token || data?.data?.token;
      if (!token) throw new Error("No auth token returned.");

      localStorage.setItem("adminAuthToken", token);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err?.message || "Login failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="w-full max-w-sm border border-black/10 rounded-xl p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-gray-900">Admin Login</h1>
        <p className="text-sm text-gray-600 mt-1">Internal access only.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="space-y-1">
            <label htmlFor="admin-email" className="text-sm font-medium text-gray-900">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full h-11 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:border-black"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="admin-password" className="text-sm font-medium text-gray-900">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full h-11 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:border-black"
            />
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-2">{error}</div>
          )}

          <button
            type="submit"
            className="w-full h-11 rounded-md bg-black text-white text-sm font-medium disabled:opacity-60"
            disabled={isLoading}
          >
            {isLoading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
