import { useEffect, useRef, useState } from "react";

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

export default function GoogleAuthButton({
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
