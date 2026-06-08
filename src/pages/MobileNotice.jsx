import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Simple notice shown on small screens. Acts like logging out then sending to the marketplace.
export default function MobileNotice() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleGoHome = async () => {
    try {
      await logout();
    } finally {
      navigate("/", { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white text-neutral-900 px-6 py-10">
      <div className="max-w-md w-full text-center space-y-6">
        <img
          src="/images/feud-logo-animation.gif"
          alt="Feud animated logo"
          className="mx-auto h-32 w-32 object-contain"
        />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Feud runs best on laptop</h1>
          <p className="text-sm text-neutral-600">
            For the smoothest experience, open Feud on a desktop or laptop browser. The full app is optimized for larger
            screenn to keep analytics, creation, and payouts clear and responsive.
          </p>
          <p className="text-xs text-neutral-500">
            If you're on a phone, please switch to a laptop or desktop and log in there for the complete experience.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleGoHome}
              className="inline-flex items-center justify-center rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-orange-700"
            >
              Back to marketplace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
