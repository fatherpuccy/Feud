import { useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Button } from "../../components/ui/button";
import { feudGamingPlatformFeudPlayerResetPasswordPOST } from "../../api/feudgamingplatformService";

const AuroraBackground = () => {
  const gradient = `
    radial-gradient(ellipse 85% 65% at 8% 8%, rgba(175, 109, 255, 0.42), transparent 60%),
    radial-gradient(ellipse 75% 60% at 75% 35%, rgba(255, 235, 170, 0.55), transparent 62%),
    radial-gradient(ellipse 70% 60% at 15% 80%, rgba(255, 100, 180, 0.40), transparent 62%),
    radial-gradient(ellipse 70% 60% at 92% 92%, rgba(120, 190, 255, 0.45), transparent 62%),
    linear-gradient(180deg, #f7eaff 0%, #fde2ea 100%)
  `;

  return (
    <div
      className="absolute inset-0 z-0"
      style={{ background: gradient }}
    />
  );
};

export default function FeudPlayerResetPassword() {
  const { slug } = useParams();
  const location = useLocation();
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const token = (searchParams.get("token") || "").trim();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!token) {
      setError("Reset link is missing. Please use the link from your email.");
      return;
    }
    if (!password || password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      await feudGamingPlatformFeudPlayerResetPasswordPOST({ data: { token, password } });
      setSuccess("Your password has been updated. You can now log in to the feud.");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err?.message || "Unable to reset password. The link may be expired or already used.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <AuroraBackground />

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-[420px] px-2 sm:px-0">
          <div className="rounded-2xl bg-white shadow-xl border border-black/5 p-6 sm:p-8">
            <div className="flex items-center justify-center gap-2 text-lg font-semibold mb-8">
              <Link to={`/feud/${slug}`}>
                <img
                  src={`${process.env.PUBLIC_URL || ""}/feud-logo.png`}
                  alt="FEUD"
                  className="h-16 object-contain"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = `${process.env.PUBLIC_URL || ""}/logo192.png`;
                  }}
                />
              </Link>
            </div>

            <div className="text-center mb-6 sm:mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-1.5 sm:mb-2 text-gray-900">
                Set a new password
              </h1>
              <p className="text-muted-foreground text-xs sm:text-sm text-gray-600">
                Enter your new password below. This link expires after 1 hour.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              <div className="space-y-1.5 sm:space-y-2">
                <label htmlFor="password" className="text-xs sm:text-sm font-medium text-gray-900">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter a new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 sm:h-12 w-full rounded-md border border-border/60 bg-white px-3 pr-10 text-sm text-gray-900 focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4 sm:size-5" /> : <Eye className="size-4 sm:size-5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <label htmlFor="confirmPassword" className="text-xs sm:text-sm font-medium text-gray-900">
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="h-11 sm:h-12 w-full rounded-md border border-border/60 bg-white px-3 pr-10 text-sm text-gray-900 focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                  >
                    {showConfirm ? <EyeOff className="size-4 sm:size-5" /> : <Eye className="size-4 sm:size-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
                  {error}
                </div>
              )}

              {success && (
                <div className="p-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
                  {success}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-11 sm:h-12 text-sm sm:text-base font-medium"
                size="md"
                disabled={isLoading || !token}
              >
                {isLoading ? "Updating..." : "Update password"}
              </Button>
            </form>

            <div className="text-center text-xs sm:text-sm text-gray-600 mt-6 sm:mt-8 flex items-center justify-center gap-2">
              <Lock className="size-4 text-muted-foreground" />
              <Link to={`/feud/${slug}`} className="text-foreground font-medium hover:underline">
                Back to feud
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
