import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Landmark } from "lucide-react";
import { ErrorAlert } from "../ErrorAlert";
import { payoutGetStatus, payoutStartOnboarding } from "../../api/payoutService";
import { isNativeApp, onAppReturn, openExternal, publicOrigin } from "../../lib/nativeApp";

// Where hosts connect the bank account their boost earnings (and referral
// earnings) are sent to every week. Onboarding happens on Stripe's own page.
export default function PayoutSetupCard() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      payoutGetStatus()
        .then((res) => {
          if (!cancelled) setStatus(res);
        })
        .catch((err) => {
          if (!cancelled) setError(err);
        });
    load();
    // In the app, Stripe opens in a browser sheet; refresh once it closes.
    const stopReturn = onAppReturn(() => {
      setStarting(false);
      load();
    });
    return () => {
      cancelled = true;
      stopReturn();
    };
  }, []);

  const startOnboarding = async () => {
    setError(null);
    setStarting(true);
    try {
      const here = `${publicOrigin()}/settings`;
      const res = await payoutStartOnboarding({ returnUrl: here, refreshUrl: here });
      if (!res?.url) throw new Error("Stripe didn't return an onboarding link. Please try again.");
      if (isNativeApp()) {
        await openExternal(res.url);
        return;
      }
      window.location.assign(res.url);
    } catch (err) {
      setError(err);
      setStarting(false);
    }
  };

  const ready = status?.ready === true;
  const started = status?.connected === true && !ready;

  return (
    <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <Landmark className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-gray-900">Payouts</h2>
          <p className="mt-1 text-sm text-gray-600">
            Your share of Boost sales, and any referral earnings, are sent to your bank account every week once
            they're 7 days old. Payouts are handled by Stripe.
          </p>

          {error && (
            <div className="mt-3">
              <ErrorAlert error={error} />
            </div>
          )}

          {!status && !error && <p className="mt-3 text-sm text-gray-500">Checking your payout account...</p>}

          {ready && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-800">
              <CheckCircle2 className="h-4 w-4" />
              Payouts are set up. You'll be paid weekly.
            </div>
          )}

          {started && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
              <Clock className="h-4 w-4" />
              Stripe still needs a few details before you can be paid.
            </div>
          )}

          {status && !ready && (
            <div className="mt-4">
              <button
                type="button"
                onClick={startOnboarding}
                disabled={starting}
                className="inline-flex items-center justify-center rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {starting ? "Opening Stripe..." : started ? "Finish payout setup" : "Set up payouts"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
