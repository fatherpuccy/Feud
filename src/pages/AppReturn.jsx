import { useLocation } from "react-router-dom";

// Where Stripe sends players who topped up from the iOS/Android app. It opens
// inside the app's browser sheet; closing the sheet returns to the app, which
// confirms the payment and refreshes their usage.
export default function AppReturn() {
  const { search } = useLocation();
  const cancelled = new URLSearchParams(search).has("topup_cancelled");

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6 py-10 text-neutral-900">
      <div className="w-full max-w-sm space-y-4 text-center">
        <img src="/feud-logo.png" alt="Feud" className="mx-auto h-20 w-auto object-contain" />
        <h1 className="text-xl font-bold">{cancelled ? "Payment cancelled" : "Payment complete"}</h1>
        <p className="text-sm text-neutral-600">
          {cancelled
            ? "Nothing was charged. Close this page to go back to the Feud app."
            : "Close this page to go back to the Feud app. Your usage updates there in a moment."}
        </p>
      </div>
    </div>
  );
}
