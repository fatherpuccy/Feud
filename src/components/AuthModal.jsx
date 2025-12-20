import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "./ErrorAlert";
import { useAuth } from "../hooks/useAuth";
import { feudGamingPlatformReferralRedeemPOST } from "../api/feudgamingplatformService";

export default function AuthModal({ open, onClose, onSuccess }) {
  const { login, signup } = useAuth();
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 640px)").matches;
  });
  const [mode, setMode] = useState("login"); // login | pre-signup | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [referralPrompted, setReferralPrompted] = useState(false);
  const [referral, setReferral] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open) {
      setMode("login");
      setEmail("");
      setPassword("");
      setUsername("");
      setReferralPrompted(false);
      setReferral("");
      setLoading(false);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 640px)");
    const handler = (e) => setIsDesktop(e.matches);
    try { mq.addEventListener("change", handler); } catch (_) { mq.addListener(handler); }
    return () => {
      try { mq.removeEventListener("change", handler); } catch (_) { mq.removeListener(handler); }
    };
  }, []);

  const doLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login({ email, password });
      onSuccess?.();
      onClose?.();
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  const doSignup = async (e) => {
    e.preventDefault();
    if (!referralPrompted) {
      setReferralPrompted(true);
      setMode("pre-signup");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await signup({ username, email, password, referral, referral_code: username });
      if (referral) {
        try {
          await feudGamingPlatformReferralRedeemPOST({ data: { referral_code: referral } });
        } catch (_) {}
      }
      onSuccess?.();
      onClose?.();
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px]"
            initial={{ x: isDesktop ? "100%" : 0, y: isDesktop ? 0 : "100%", opacity: 0 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={{ x: isDesktop ? "100%" : 0, y: isDesktop ? 0 : "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <div className="h-full bg-white/70 backdrop-blur-md border-l border-white/40 shadow-xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  {mode === "signup" || mode === "pre-signup" ? "Sign Up" : "Log In"}
                </h3>
                <button className="text-gray-500 hover:text-gray-700" onClick={onClose}>Close</button>
              </div>
              <div className="mt-4 space-y-3">
                {error && <ErrorAlert error={error} />}

                {mode === "login" && (
                  <form onSubmit={doLogin} className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium">Email</label>
                      <input className="mt-1 w-full border rounded-md px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium">Password</label>
                      <input className="mt-1 w-full border rounded-md px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
                    </div>
                    <button disabled={loading} className="w-full bg-primary-600 text-white py-2 rounded-md hover:bg-primary-700 disabled:opacity-50">
                      {loading ? "Logging in..." : "Log In"}
                    </button>
                    <div className="text-sm text-gray-500">
                      No account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setReferralPrompted(true);
                          setMode("pre-signup");
                        }}
                        className="text-primary-700"
                      >
                        Sign up instead
                      </button>
                    </div>
                  </form>
                )}

                {mode !== "login" && (
                  <>
                    {mode === "pre-signup" && (
                      <div className="space-y-3">
                        <div className="text-gray-700 font-medium">Do you have a referral link?</div>
                        <input className="w-full border rounded-md px-3 py-2" placeholder="Paste referral (optional)" value={referral} onChange={(e) => setReferral(e.target.value)} />
                        <div className="flex gap-2">
                          <button onClick={() => setMode("signup")} className="flex-1 border border-gray-300 px-3 py-2 rounded-md hover:bg-gray-50">Skip</button>
                          <button onClick={() => setMode("signup")} className="flex-1 bg-primary-600 text-white px-3 py-2 rounded-md hover:bg-primary-700">Continue</button>
                        </div>
                      </div>
                    )}

                    {mode === "signup" && (
                      <form onSubmit={doSignup} className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium">Username</label>
                          <input className="mt-1 w-full border rounded-md px-3 py-2" value={username} onChange={(e) => setUsername(e.target.value)} required />
                        </div>
                        <div>
                          <label className="block text-sm font-medium">Email</label>
                          <input className="mt-1 w-full border rounded-md px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
                        </div>
                        <div>
                          <label className="block text-sm font-medium">Password</label>
                          <input className="mt-1 w-full border rounded-md px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
                        </div>
                        <button disabled={loading} className="w-full bg-primary-600 text-white py-2 rounded-md hover:bg-primary-700 disabled:opacity-50">
                          {loading ? "Creating..." : "Create Account"}
                        </button>
                        <div className="text-sm text-gray-500">
                          Already have an account? <button type="button" onClick={() => setMode("login")} className="text-primary-700">Log in</button>
                        </div>
                      </form>
                    )}
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
