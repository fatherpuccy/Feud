import { useCallback, useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Loader2, Mail, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { authenticationAuthForgotPasswordPOST } from "../../api/authenticationService";
import { SHIPS_FROM_COUNTRIES } from "../../constants/shipsFromCountries";
import GoogleAuthButton from "./GoogleAuthButton";

// Login / signup dialog for the home page. It renders inside `.feud-home`, so it
// picks up the page's light/dark `--k-*` colour tokens.

const inputClass =
  "h-11 w-full rounded-md border border-[color:var(--k-border)] bg-[color:var(--k-surface)] px-3 text-sm text-[color:var(--k-fg)] placeholder:text-[color:var(--k-faint)] transition-colors focus:border-[#ff5a1f] focus:outline-none focus:ring-2 focus:ring-[#ff5a1f]/25 disabled:opacity-60";
const primaryButtonClass =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#ff5a1f] text-sm font-bold text-black transition-colors hover:bg-[#ff7a45] disabled:cursor-not-allowed disabled:opacity-60";
const linkButtonClass = "font-bold text-[#ff5a1f] hover:underline";

function Field({ label, htmlFor, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-[color:var(--k-fg)]">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-[color:var(--k-muted)]">{hint}</p>}
    </div>
  );
}

function PasswordInput({ id, value, onChange, placeholder, autoComplete, disabled }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        required
        className={`${inputClass} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[color:var(--k-muted)] transition-colors hover:text-[color:var(--k-fg)]"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function Notice({ tone = "error", children }) {
  if (!children) return null;
  const toneClass = tone === "error"
    ? "border-[#e5484d]/40 bg-[#e5484d]/10 text-[#e5484d]"
    : "border-[#22c55e]/40 bg-[#22c55e]/10 text-[color:var(--k-live-text)]";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-md border px-3 py-2 text-sm font-medium ${toneClass}`}>
      {children}
    </div>
  );
}

function OrDivider() {
  return (
    <div className="relative my-4">
      <div className="absolute inset-0 flex items-center" aria-hidden="true">
        <div className="w-full border-t border-[color:var(--k-elevated)]" />
      </div>
      <div className="relative flex justify-center text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--k-muted)]">
        <span className="bg-[color:var(--k-bg)] px-3">or</span>
      </div>
    </div>
  );
}

function SubmitButton({ busy, busyLabel, children }) {
  return (
    <button type="submit" disabled={busy} className={primaryButtonClass}>
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {busy ? busyLabel : children}
    </button>
  );
}

/* ---------- Views ---------- */

function LoginView({ busy, setBusy, onGoogle, googleTheme, onForgot, onSwitch, onDone }) {
  const { login } = useAuth();
  const id = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const identifier = email.trim();
      await login({ email: identifier, username: identifier, password });
      onDone();
    } catch (err) {
      setError(err?.message || "Invalid email or password. Please try again.");
      setBusy(false);
    }
  };

  return (
    <>
      <GoogleAuthButton onCredential={onGoogle} disabled={busy} theme={googleTheme} text="signin_with" />
      <OrDivider />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" htmlFor={`${id}-email`}>
          <div className="relative">
            <input
              id={`${id}-email`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="anna@gmail.com"
              autoComplete="email"
              autoFocus
              disabled={busy}
              required
              className={`${inputClass} pr-10`}
            />
            <Mail className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--k-muted)]" />
          </div>
        </Field>
        <Field label="Password" htmlFor={`${id}-password`}>
          <PasswordInput
            id={`${id}-password`}
            value={password}
            onChange={setPassword}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={busy}
          />
        </Field>
        <div className="-mt-1 flex justify-end">
          <button type="button" onClick={() => onForgot(email)} className="text-sm font-semibold text-[color:var(--k-muted)] hover:text-[color:var(--k-fg)]">
            Forgot password?
          </button>
        </div>
        <Notice>{error}</Notice>
        <SubmitButton busy={busy} busyLabel="Logging in...">Log In</SubmitButton>
      </form>
      <p className="mt-5 text-center text-sm text-[color:var(--k-muted)]">
        Don&apos;t have an account?{" "}
        <button type="button" onClick={onSwitch} className={linkButtonClass}>Sign Up</button>
      </p>
    </>
  );
}

function ForgotView({ initialEmail, onBack }) {
  const id = useId();
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSent("");
    setBusy(true);
    try {
      await authenticationAuthForgotPasswordPOST({ data: { email: email.trim().toLowerCase() } });
      setSent("If an account exists for that email, a reset link is on its way.");
    } catch (err) {
      setError(err?.message || "Unable to send the reset email. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="mb-4 text-sm text-[color:var(--k-muted)]">
        Enter the email on your account and we&apos;ll send you a link to reset your password.
      </p>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" htmlFor={`${id}-email`}>
          <input
            id={`${id}-email`}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="anna@gmail.com"
            autoComplete="email"
            autoFocus
            disabled={busy}
            required
            className={inputClass}
          />
        </Field>
        <Notice>{error}</Notice>
        <Notice tone="success">{sent}</Notice>
        <SubmitButton busy={busy} busyLabel="Sending...">Send reset link</SubmitButton>
      </form>
      <p className="mt-5 text-center text-sm text-[color:var(--k-muted)]">
        Remembered it?{" "}
        <button type="button" onClick={onBack} className={linkButtonClass}>Back to log in</button>
      </p>
    </>
  );
}

function SignupView({ busy, setBusy, onGoogle, googleTheme, onSwitch, onDone }) {
  const { signup } = useAuth();
  const id = useId();
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    password: "",
    phone: "",
    country_of_residence: "",
    referral: "",
  });
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [key, key === "password" ? value : value.trim()])
      );
      await signup(payload);
      onDone();
    } catch (err) {
      setError(err?.message || "Failed to sign up. Please try again.");
      setBusy(false);
    }
  };

  return (
    <>
      <GoogleAuthButton onCredential={onGoogle} disabled={busy} theme={googleTheme} text="signup_with" />
      <OrDivider />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" htmlFor={`${id}-first`}>
            <input id={`${id}-first`} value={form.first_name} onChange={set("first_name")} placeholder="Anna" autoComplete="given-name" autoFocus disabled={busy} required className={inputClass} />
          </Field>
          <Field label="Last name" htmlFor={`${id}-last`}>
            <input id={`${id}-last`} value={form.last_name} onChange={set("last_name")} placeholder="Johnson" autoComplete="family-name" disabled={busy} required className={inputClass} />
          </Field>
        </div>
        <Field label="Username" htmlFor={`${id}-username`}>
          <input id={`${id}-username`} value={form.username} onChange={set("username")} placeholder="yourname" autoComplete="username" disabled={busy} required className={inputClass} />
        </Field>
        <Field label="Email" htmlFor={`${id}-email`}>
          <input id={`${id}-email`} type="email" value={form.email} onChange={set("email")} placeholder="anna@gmail.com" autoComplete="email" disabled={busy} required className={inputClass} />
        </Field>
        <Field label="Password" htmlFor={`${id}-password`}>
          <PasswordInput
            id={`${id}-password`}
            value={form.password}
            onChange={(value) => setForm((f) => ({ ...f, password: value }))}
            placeholder="Create a strong password"
            autoComplete="new-password"
            disabled={busy}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone" htmlFor={`${id}-phone`}>
            <input id={`${id}-phone`} type="tel" value={form.phone} onChange={set("phone")} placeholder="+1 555 000 0000" autoComplete="tel" disabled={busy} required className={inputClass} />
          </Field>
          <Field label="Country" htmlFor={`${id}-country`}>
            <select id={`${id}-country`} value={form.country_of_residence} onChange={set("country_of_residence")} disabled={busy} required className={`${inputClass} cursor-pointer`}>
              <option value="" className="bg-[color:var(--k-bg)]">Select</option>
              {SHIPS_FROM_COUNTRIES.map((name) => (
                <option key={name} value={name} className="bg-[color:var(--k-bg)]">{name}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field
          label={<>Referral code <span className="font-normal text-[color:var(--k-muted)]">(optional)</span></>}
          htmlFor={`${id}-referral`}
          hint="Referred by another host? Enter their code."
        >
          <input
            id={`${id}-referral`}
            value={form.referral}
            onChange={(e) => setForm((f) => ({ ...f, referral: e.target.value.toUpperCase() }))}
            placeholder="e.g. A1B2C3D4"
            autoComplete="off"
            disabled={busy}
            className={`${inputClass} uppercase tracking-wider`}
          />
        </Field>
        <Notice>{error}</Notice>
        <SubmitButton busy={busy} busyLabel="Creating account...">Create account</SubmitButton>
      </form>
      <p className="mt-5 text-center text-sm text-[color:var(--k-muted)]">
        Have an account?{" "}
        <button type="button" onClick={onSwitch} className={linkButtonClass}>Log In</button>
      </p>
    </>
  );
}

// Shown when a Google sign-in would create a new account: the account is only
// created once the person enters a referral code or skips it.
function ReferralView({ credential, onBack, onDone }) {
  const { loginWithGoogle } = useAuth();
  const id = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const finish = async (options) => {
    setError("");
    setBusy(true);
    try {
      const res = await loginWithGoogle(credential, options);
      if (res?.needs_referral) throw new Error("Google sign-in failed. Please try again.");
      onDone();
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const referral = code.trim();
    if (!referral) {
      setError("Enter a referral code, or continue without one.");
      return;
    }
    finish({ referral });
  };

  return (
    <>
      <p className="mb-4 text-sm text-[color:var(--k-muted)]">
        If another host referred you to FEUD, enter their code to finish creating your account.
      </p>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Referral code" htmlFor={`${id}-code`}>
          <input
            id={`${id}-code`}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. A1B2C3D4"
            autoComplete="off"
            autoFocus
            disabled={busy}
            className={`${inputClass} uppercase tracking-wider`}
          />
        </Field>
        <Notice>{error}</Notice>
        <SubmitButton busy={busy} busyLabel="Creating account...">Continue with code</SubmitButton>
      </form>
      <button
        type="button"
        onClick={() => finish({ skip_referral: true })}
        disabled={busy}
        className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-md bg-[color:var(--k-elevated)] text-sm font-bold text-[color:var(--k-fg)] transition-colors hover:bg-[color:var(--k-elevated-2)] disabled:opacity-60"
      >
        I don&apos;t have a referral code
      </button>
      <button type="button" onClick={onBack} disabled={busy} className="mt-3 w-full text-sm font-semibold text-[color:var(--k-muted)] hover:text-[color:var(--k-fg)]">
        Back
      </button>
    </>
  );
}

/* ---------- Dialog ---------- */

const TITLES = {
  login: "Log in to FEUD",
  signup: "Join FEUD",
  forgot: "Reset your password",
  referral: "Do you have a referral code?",
};

export default function HomeAuthModal({ initialView = "login", theme = "light", logo, onClose, onAuthenticated }) {
  const { loginWithGoogle } = useAuth();
  const reduceMotion = useReducedMotion();
  const titleId = useId();
  const [view, setView] = useState(initialView);
  const [busy, setBusy] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [pendingCredential, setPendingCredential] = useState(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Lock page scroll, close on Escape, and hand focus back to the opener on close.
  useEffect(() => {
    const opener = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onCloseRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      if (opener && typeof opener.focus === "function") opener.focus();
    };
  }, []);

  const switchView = (next) => {
    setGoogleError("");
    setBusy(false);
    setView(next);
  };

  const handleGoogle = useCallback(async (credential) => {
    setGoogleError("");
    setBusy(true);
    try {
      const res = await loginWithGoogle(credential);
      if (res?.needs_referral) {
        setPendingCredential(credential);
        setBusy(false);
        setView("referral");
        return;
      }
      onAuthenticated();
    } catch (err) {
      setGoogleError(err?.message || "Google sign-in failed. Please try again.");
      setBusy(false);
    }
  }, [loginWithGoogle, onAuthenticated]);

  const googleTheme = theme === "dark" ? "filled_black" : "outline";
  const showTabs = view === "login" || view === "signup";

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-md sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[color:var(--k-elevated)] bg-[color:var(--k-bg)] text-[color:var(--k-fg)] shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-w-[440px] sm:rounded-xl"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32, scale: 0.98 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          {logo}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[color:var(--k-fg)] transition-colors hover:bg-[color:var(--k-elevated)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-6 pt-2 no-scrollbar">
          <h2 id={titleId} className="text-2xl font-bold leading-tight">{TITLES[view]}</h2>

          {showTabs && (
            <div className="mt-4 grid grid-cols-2 border-b border-[color:var(--k-elevated)]" role="tablist" aria-label="Account">
              {[["login", "Log In"], ["signup", "Sign Up"]].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={view === key}
                  onClick={() => switchView(key)}
                  className={`-mb-px border-b-2 pb-2.5 text-[15px] font-bold transition-colors ${view === key ? "border-[#ff5a1f] text-[color:var(--k-fg)]" : "border-transparent text-[color:var(--k-muted)] hover:text-[color:var(--k-fg)]"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="mt-5">
            {googleError && showTabs && <div className="mb-4"><Notice>{googleError}</Notice></div>}
            {view === "login" && (
              <LoginView
                busy={busy}
                setBusy={setBusy}
                onGoogle={handleGoogle}
                googleTheme={googleTheme}
                onForgot={(email) => { setForgotEmail(email); switchView("forgot"); }}
                onSwitch={() => switchView("signup")}
                onDone={onAuthenticated}
              />
            )}
            {view === "signup" && (
              <SignupView
                busy={busy}
                setBusy={setBusy}
                onGoogle={handleGoogle}
                googleTheme={googleTheme}
                onSwitch={() => switchView("login")}
                onDone={onAuthenticated}
              />
            )}
            {view === "forgot" && <ForgotView initialEmail={forgotEmail} onBack={() => switchView("login")} />}
            {view === "referral" && (
              <ReferralView
                credential={pendingCredential}
                onBack={() => { setPendingCredential(null); switchView("signup"); }}
                onDone={onAuthenticated}
              />
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
