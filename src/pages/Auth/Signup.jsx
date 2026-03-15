import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../hooks/useAuth";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import { SHIPS_FROM_COUNTRIES } from "../../constants/shipsFromCountries";

const inputClass =
  "h-12 w-full rounded-md border border-black/15 bg-white px-3 text-sm text-neutral-900 shadow-sm outline-none transition focus:border-neutral-500";

export default function Signup({ onSwitchToLogin, onSuccess }) {
  const navigate = useNavigate();
  const { signup, loginWithGoogle, isAuthenticated, loading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateRegion, setStateRegion] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const referral = "";

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    if (onSuccess) {
      onSuccess();
      return;
    }

    const isMobile =
      typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width: 767px)").matches;
    navigate(isMobile ? "/mobile-desktop" : "/profile", { replace: true });
  }, [authLoading, isAuthenticated, navigate, onSuccess]);

  const handleGoogleCredential = useCallback(
    async (credential) => {
      setError("");
      setIsLoading(true);
      try {
        await loginWithGoogle(credential);
      } catch (err) {
        setError(err?.message || "Google sign-in failed. Please try again.");
        throw new Error(err?.message || "Google sign-in failed. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [loginWithGoogle]
  );

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await signup({
        email: String(email || "").trim(),
        password,
        username: String(username || "").trim(),
        first_name: String(firstName || "").trim(),
        last_name: String(lastName || "").trim(),
        phone: String(phone || "").trim(),
        country_of_residence: String(country || "").trim(),
        address_line1: String(addressLine1 || "").trim(),
        address_line2: String(addressLine2 || "").trim(),
        city: String(city || "").trim(),
        state_region: String(stateRegion || "").trim(),
        postal_code: String(postalCode || "").trim(),
        referral,
        referral_code: String(username || "").trim(),
      });
    } catch (err) {
      setError(err?.message || "Failed to sign up. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen text-neutral-900 selection:bg-neutral-900 selection:text-white font-sans antialiased">
      <div className="pointer-events-none fixed inset-0 z-0 bg-[#f7f8fa]">
        <div className="absolute -left-[10%] -top-[12%] h-[36%] w-[36%] rounded-full bg-white/80 blur-[120px]" />
        <div className="absolute -bottom-[8%] -right-[10%] h-[36%] w-[36%] rounded-full bg-black/[0.04] blur-[130px]" />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-3xl">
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

          <div className="max-h-[86vh] overflow-y-auto rounded-sm border border-black/10 bg-white/85 p-6 shadow-sm backdrop-blur-sm sm:p-8">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">Create your account</h1>
              <p className="mt-2 text-sm text-neutral-600">Join FEUD by entering your details</p>
            </div>

            <GoogleAuthButton onCredential={handleGoogleCredential} disabled={isLoading} text="continue_with" className="mb-4" />
            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-black/10" />
              </div>
              <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                <span className="bg-white px-3">or</span>
              </div>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="first_name" className="text-sm font-medium text-neutral-900">
                    First name
                  </label>
                  <input
                    id="first_name"
                    type="text"
                    placeholder="Anna"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="last_name" className="text-sm font-medium text-neutral-900">
                    Last name
                  </label>
                  <input
                    id="last_name"
                    type="text"
                    placeholder="Johnson"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="username" className="text-sm font-medium text-neutral-900">
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    placeholder="yourname"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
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
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-neutral-900">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a strong password"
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="phone" className="text-sm font-medium text-neutral-900">
                    Phone
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    placeholder="+1 555 000 0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="country" className="text-sm font-medium text-neutral-900">
                    Country of residence
                  </label>
                  <select
                    id="country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    required
                    className={inputClass}
                  >
                    <option value="">Select country</option>
                    {SHIPS_FROM_COUNTRIES.map((countryName) => (
                      <option key={countryName} value={countryName}>
                        {countryName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="address_line1" className="text-sm font-medium text-neutral-900">
                  Address line 1
                </label>
                <input
                  id="address_line1"
                  type="text"
                  placeholder="123 Market Street"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  required
                  className={inputClass}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="address_line2" className="text-sm font-medium text-neutral-900">
                  Address line 2 (optional)
                </label>
                <input
                  id="address_line2"
                  type="text"
                  placeholder="Apt, suite, unit"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <label htmlFor="city" className="text-sm font-medium text-neutral-900">
                    City
                  </label>
                  <input
                    id="city"
                    type="text"
                    placeholder="Los Angeles"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="state_region" className="text-sm font-medium text-neutral-900">
                    State / region
                  </label>
                  <input
                    id="state_region"
                    type="text"
                    placeholder="CA"
                    value={stateRegion}
                    onChange={(e) => setStateRegion(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="postal_code" className="text-sm font-medium text-neutral-900">
                    Postal code
                  </label>
                  <input
                    id="postal_code"
                    type="text"
                    placeholder="90015"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              {error ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
              ) : null}

              <Button
                type="submit"
                size="md"
                disabled={isLoading}
                className="h-12 w-full rounded-full border border-orange-600 bg-orange-600 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-orange-700 focus:ring-orange-500"
              >
                {isLoading ? "Signing up..." : "Create account"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-neutral-600">
              Have an account?{" "}
              {onSwitchToLogin ? (
                <button type="button" onClick={onSwitchToLogin} className="font-medium text-neutral-900 hover:underline">Log In</button>
              ) : (
                <Link to="/login" className="font-medium text-neutral-900 hover:underline">Log In</Link>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
