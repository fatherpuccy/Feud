import { useEffect, useRef, useState } from "react";
import { isNativeApp, nativePlatform } from "../../lib/nativeApp";

const GOOGLE_SCRIPT_ID = "google-identity-service";
const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let googleScriptPromise = null;

function ensureGoogleScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google sign-in is unavailable in this environment."));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (googleScriptPromise) {
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_SCRIPT_ID);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google sign-in script.")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google sign-in script."));
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

let nativeGoogleReady = null;

// Google blocks its web sign-in inside app webviews, so the iOS/Android apps
// use the native Google sign-in and hand the backend the same kind of ID token.
function ensureNativeGoogle(webClientId, iosClientId) {
  if (!nativeGoogleReady) {
    nativeGoogleReady = import("@capgo/capacitor-social-login").then(async ({ SocialLogin }) => {
      await SocialLogin.initialize({
        google: {
          webClientId,
          iOSClientId: iosClientId || undefined,
          iOSServerClientId: webClientId,
          mode: "online",
        },
      });
      return SocialLogin;
    });
    nativeGoogleReady.catch(() => {
      nativeGoogleReady = null;
    });
  }
  return nativeGoogleReady;
}

const NATIVE_TEXT = {
  continue_with: "Continue with Google",
  signin_with: "Sign in with Google",
  signup_with: "Sign up with Google",
  signin: "Sign in with Google",
};

function NativeGoogleButton({ onCredential, disabled, text, className, webClientId, iosClientId }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (disabled || busy) return;
    setError("");
    setBusy(true);
    try {
      const SocialLogin = await ensureNativeGoogle(webClientId, iosClientId);
      const res = await SocialLogin.login({ provider: "google", options: { scopes: ["email", "profile"] } });
      const credential = res?.result?.idToken;
      if (!credential) {
        setError("Google did not return a credential. Please try again.");
        return;
      }
      await onCredential(credential);
    } catch (e) {
      const msg = String(e?.message || "");
      if (!/cancel/i.test(msg)) setError(msg || "Google sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || busy}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-800 disabled:opacity-60"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        {NATIVE_TEXT[text] || NATIVE_TEXT.continue_with}
      </button>
      {error ? <div className="mt-2 text-xs text-red-600">{error}</div> : null}
    </div>
  );
}

export default function GoogleAuthButton(props) {
  const webClientId = String(process.env.REACT_APP_GOOGLE_CLIENT_ID || "").trim();
  const iosClientId = String(process.env.REACT_APP_GOOGLE_IOS_CLIENT_ID || "").trim();
  if (isNativeApp()) {
    // iOS needs its own client ID; until it exists (and Sign in with Apple is
    // offered alongside, per App Store rule 4.8) the iOS app hides Google.
    if (!webClientId || (nativePlatform() === "ios" && !iosClientId)) return null;
    return (
      <NativeGoogleButton
        {...props}
        text={props.text || "continue_with"}
        webClientId={webClientId}
        iosClientId={iosClientId}
      />
    );
  }
  return <WebGoogleAuthButton {...props} />;
}

function WebGoogleAuthButton({
  onCredential,
  disabled = false,
  text = "continue_with",
  theme = "outline",
  className = "",
}) {
  const containerRef = useRef(null);
  const [error, setError] = useState("");
  const clientId = String(process.env.REACT_APP_GOOGLE_CLIENT_ID || "").trim();

  useEffect(() => {
    if (!clientId) return undefined;

    let cancelled = false;

    const renderButton = () => {
      if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
      try {
        setError("");
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (disabled) return;
            const credential = response?.credential;
            if (!credential) {
              setError("Google did not return a credential. Please try again.");
              return;
            }
            try {
              await onCredential(credential);
            } catch (e) {
              setError(e?.message || "Google sign-in failed. Please try again.");
            }
          },
        });

        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme,
          size: "large",
          text,
          shape: "rectangular",
          logo_alignment: "left",
          width: Math.max(280, Math.round(containerRef.current.offsetWidth || 320)),
        });
      } catch (_) {
        setError("Google sign-in is unavailable right now.");
      }
    };

    ensureGoogleScript()
      .then(renderButton)
      .catch((e) => {
        if (!cancelled) setError(e?.message || "Unable to load Google sign-in.");
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, onCredential, disabled, text, theme]);

  if (!clientId) {
    return (
      <div className={className}>
        <button
          type="button"
          disabled
          className="w-full h-11 sm:h-12 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-500 cursor-not-allowed"
        >
          Continue with Google
        </button>
        <div className="mt-2 text-xs text-amber-700">
          Google sign-in is not configured. Set <code>REACT_APP_GOOGLE_CLIENT_ID</code> and restart the app.
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className={disabled ? "pointer-events-none opacity-60" : ""}>
        <div ref={containerRef} className="w-full min-h-[40px] flex items-center justify-center" />
      </div>
      {error ? <div className="mt-2 text-xs text-red-600">{error}</div> : null}
    </div>
  );
}
