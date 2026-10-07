import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../hooks/useAuth";
import { authenticationAuthForgotPasswordPOST } from "../../api/authenticationService";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import GoogleReferralPrompt from "../../components/auth/GoogleReferralPrompt";
import { getAuthRedirect, withAuthRedirect } from "../../lib/authRedirect";

const inputClass =
  "h-12 w-full rounded-md border border-black/15 bg-white px-3 text-sm text-neutral-900 shadow-sm outline-none transition focus:border-neutral-500";

export default function Login({ onSwitchToSignup, onSuccess }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { login, loginWithGoogle, isAuthenticated, loading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState(null);

  // Finish a new Google account once the person answers the referral prompt
  const handleGoogleReferral = useCallback(
    async (referralOptions) => {
      const res = await loginWithGoogle(pendingGoogleCredential, referralOptions);
      if (res?.needs_referral) throw new Error("Google sign-in failed. Please try again.");
      setPendingGoogleCredential(null);
    },
    [loginWithGoogle, pendingGoogleCredential]
  );

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    if (onSuccess) {
      onSuccess();
      return;
    }

    navigate(getAuthRedirect(search), { replace: true });
  }, [authLoading, isAuthenticated, navigate, onSuccess, search]);

  const handleGoogleCredential = useCallback(
    async (credential) => {
      setError("");
      setResetMessage("");
      setResetError("");
      setIsLoading(true);
      try {
        const res = await loginWithGoogle(credential);
        if (res?.needs_referral) setPendingGoogleCredential(credential);
      } catch (err) {
        setError(err?.message || "Google sign-in failed. Please try again.");
        throw new Error(err?.message || "Google sign-in failed. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [loginWithGoogle]
  );

  const handleForgotPassword = useCallback(async () => {
    const userEmail = String(email || "").trim().toLowerCase();
    setError("");
    setResetMessage("");
    setResetError("");

    if (!userEmail) {
      setResetError("Enter your email address first.");
      return;
    }

    setResetLoading(true);
    try {
      await authenticationAuthForgotPasswordPOST({ data: { email: userEmail } });
      setResetMessage("If an account exists, a reset link has been sent.");
    } catch (err) {
      setResetError(err?.message || "Unable to send reset email.");
    } finally {
      setResetLoading(false);
    }
  }, [email]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResetMessage("");
    setResetError("");

    if (isForgotMode) {
      await handleForgotPassword();
      return;
    }

    setIsLoading(true);
    try {
      const identifier = String(email || "").trim();
      await login({ email: identifier, username: identifier, password });
    } catch (err) {
      setError(err?.message || "Invalid email or password. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const switchToForgotMode = () => {
    setIsForgotMode(true);
    setError("");
    setResetError("");
    setResetMessage("");
  };

  const switchToLoginMode = () => {
    setIsForgotMode(false);
    setError("");
    setResetError("");
    setResetMessage("");
  };

  return (
    <div className="relative min-h-screen text-neutral-900 selection:bg-neutral-900 selection:text-white font-sans antialiased">
      {pendingGoogleCredential ? (
        <GoogleReferralPrompt onSubmit={handleGoogleReferral} onCancel={() => setPendingGoogleCredential(null)} />
      ) : null}
      <div className="pointer-events-none fixed inset-0 z-0 bg-[#f7f8fa]">
        <div className="absolute -left-[10%] -top-[12%] h-[36%] w-[36%] rounded-full bg-white/80 blur-[120px]" />
        <div className="absolute -bottom-[8%] -right-[10%] h-[36%] w-[36%] rounded-full bg-black/[0.04] blur-[130px]" />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-6 block">
            <img
              src={`${process.env.PUBLIC_URL || ""}/feud-logo.png`}
              alt="FEUD"
              className="mx-auto h-16 w-auto opacity-95 transition-opacity hover:opacity-100 sm:h-20"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = `${process.env.PUBLIC_URL || ""}/logo192.png`;
              }}
            />
          </Link>

          <div className="rounded-sm border border-black/10 bg-white/85 p-6 shadow-sm backdrop-blur-sm sm:p-8">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">Welcome back</h1>
              <p className="mt-2 text-sm text-neutral-600">Please enter your details</p>
            </div>

            {!isForgotMode ? (
              <>
                <GoogleAuthButton
                  onCredential={handleGoogleCredential}
                  disabled={isLoading || resetLoading}
                  text="continue_with"
                  className="mb-4"
                />
                <div className="relative mb-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-black/10" />
                  </div>
                  <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                    <span className="bg-white px-3">or</span>
                  </div>
                </div>
              </>
            ) : null}

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-neutral-900">
                  Email
                </label>
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    placeholder="anna@gmail.com"
                    value={email}
                    autoComplete="off"
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={`${inputClass} pr-10`}
                  />
                  <Mail className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500" />
                </div>
              </div>

              {!isForgotMode ? (
                <>
                  <div className="space-y-2">
                    <label htmlFor="password" className="text-sm font-medium text-neutral-900">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 transition-colors hover:text-neutral-900"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <label className="flex cursor-pointer items-center gap-2 select-none text-neutral-700">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border border-black/20 text-orange-600 focus:ring-orange-500"
                      />
                      <span>Remember for 30 days</span>
                    </label>
                    <button
                      type="button"
                      onClick={switchToForgotMode}
                      className="font-medium text-neutral-900 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                </>
              ) : null}

              {error ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
              ) : null}
              {resetError ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{resetError}</div>
              ) : null}
              {resetMessage ? (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {resetMessage}
                </div>
              ) : null}

              <Button
                type="submit"
                size="md"
                disabled={isLoading || resetLoading}
                className="h-12 w-full rounded-full border border-orange-600 bg-orange-600 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-orange-700 focus:ring-orange-500"
              >
                {isForgotMode ? (resetLoading ? "Sending..." : "Send reset link") : isLoading ? "Signing in..." : "Log in"}
              </Button>
            </form>

            {!isForgotMode ? (
              <p className="mt-6 text-center text-sm text-neutral-600">
                Don&apos;t have an account?{" "}
                {onSwitchToSignup ? (
                  <button type="button" onClick={onSwitchToSignup} className="font-medium text-neutral-900 hover:underline">Sign Up</button>
                ) : (
                  <Link to={withAuthRedirect("/signup", search)} className="font-medium text-neutral-900 hover:underline">Sign Up</Link>
                )}
              </p>
            ) : (
              <p className="mt-6 text-center text-sm text-neutral-600">
                Remembered your password?{" "}
                <button type="button" onClick={switchToLoginMode} className="font-medium text-neutral-900 hover:underline">
                  Back to login
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
