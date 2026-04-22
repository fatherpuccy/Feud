import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { useAuth } from "../hooks/useAuth";
import {
  paymentStripeConnectOnboardingPOST,
  paymentStripeConnectStatusGET,
} from "../api/paymentService";
import {
  getSellerPayoutStatusDetails,
  isSellerPayoutReady,
  setLocalPayoutStatusMeta,
} from "../lib/payoutSetup";

// Stripe wordmark as an inline SVG so no external asset is needed.
function StripeLogo({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 60 25"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Stripe"
    >
      <path
        d="M59.64 14.28h-8.06c.19 1.93 1.6 2.55 3.2 2.55 1.64 0 2.96-.37 4.05-.95v3.32a8.33 8.33 0 0 1-4.56 1.1c-4.01 0-6.83-2.5-6.83-7.48 0-4.19 2.39-7.52 6.3-7.52 3.92 0 5.96 3.28 5.96 7.5 0 .4-.04 1.26-.06 1.48zm-5.92-5.62c-1.03 0-2.17.73-2.17 2.58h4.25c0-1.85-1.07-2.58-2.08-2.58zM40.95 20.3c-1.44 0-2.32-.6-2.9-1.04l-.02 4.63-4.12.87V5.57h3.76l.08 1.02a4.7 4.7 0 0 1 3.23-1.29c2.9 0 5.62 2.6 5.62 7.4 0 5.23-2.7 7.6-5.65 7.6zM40 8.95c-.95 0-1.54.34-1.97.81l.03 6.43c.4.44.98.78 1.94.78 1.52 0 2.54-1.65 2.54-4 0-2.3-1.04-4.02-2.54-4.02zM28.24 5.57h4.13v14.44h-4.13V5.57zm0-4.7L32.37 0v3.36l-4.13.88V.87zm-4.32 9.35v9.79H19.8V5.57h3.7l.12 1.22c1-1.77 2.96-1.5 3.51-1.3v3.88c-.52-.17-2.35-.48-3.21.85zm-9.94 6.65c0 2.06 2.55 1.33 3.06.5v3.16c-.55.3-1.5.72-2.91.72-2.57 0-4.3-1.87-4.3-4.45V9.24H7.56V5.57h2.27V2.16l4.15-.88v4.29h3.06v3.67h-3.06v5.98zm-13.89 2.3c-1.17 0-1.9-.49-1.9-1.6 0-1.39 1.09-1.95 2.85-1.95.5 0 1.16.07 1.66.17v2.52c-.5.56-1.5.86-2.61.86zm1.54-12.3c-1.9 0-3.86.8-4.97 1.64l1.49 2.8c.91-.67 2.09-1.2 3.32-1.2 1.68 0 2.06.88 2.06 1.65v.26c-.56-.1-1.27-.2-1.9-.2-3.35 0-5.6 1.43-5.6 4.32 0 2.68 1.92 4.11 4.44 4.11 1.74 0 2.97-.7 3.72-1.43l.15 1.2h3.7v-7.96c0-3.55-1.84-5.19-6.41-5.19z"
        fill="currentColor"
      />
    </svg>
  );
}

function StatusIcon({ ready, pending }) {
  if (ready) {
    return (
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100">
        <svg className="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </span>
    );
  }
  if (pending) {
    return (
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
        <svg className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
      <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 110 20A10 10 0 0112 2z" />
      </svg>
    </span>
  );
}

export default function PayoutSetup() {
  const { user, refresh, setUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [returnBanner, setReturnBanner] = useState(null);

  const payoutReady = isSellerPayoutReady(user);
  const payoutStatusDetails = getSellerPayoutStatusDetails(user);
  // True when a Stripe account exists but onboarding may not be complete yet
  const payoutConnected = payoutReady || String(user?.provider_payout_status || "").trim().toLowerCase() === "pending" || Boolean(String(user?.stripe_account_id || "").trim());

  const stripeReturn = searchParams.get("stripe_return") === "1";
  const stripeRefresh = searchParams.get("stripe_refresh") === "1";

  const syncStripeStatus = useCallback(async () => {
    const statusResponse = await paymentStripeConnectStatusGET();
    const nextStatus = String(
      statusResponse?.provider_payout_status || (statusResponse?.ready ? "ready" : "pending")
    ).trim().toLowerCase();

    setLocalPayoutStatusMeta({
      status: nextStatus === "ready" ? "ready" : nextStatus === "pending" ? "pending" : "error",
      lastUpdatedAt: new Date().toISOString(),
      lastError: String(statusResponse?.provider_last_error || "").trim(),
    });

    if (setUser) {
      setUser((prev) => ({
        ...(prev || {}),
        provider_payout_status: nextStatus,
        provider_consumer_id: statusResponse?.provider_consumer_id || prev?.provider_consumer_id || "",
        provider_payout_destination_id:
          statusResponse?.provider_payout_destination_id || prev?.provider_payout_destination_id || "",
        provider_payout_ready_at:
          statusResponse?.provider_payout_ready_at || prev?.provider_payout_ready_at || "",
        provider_last_error: statusResponse?.provider_last_error || "",
      }));
    }

    await refresh().catch(() => {});
    return statusResponse;
  }, [refresh, setUser]);

  useEffect(() => {
    let isActive = true;

    const run = async () => {
      if (stripeReturn) {
        setReturnBanner("success");
        try {
          await syncStripeStatus();
        } catch (err) {
          if (isActive) {
            setError(err);
          }
        }
        if (isActive) {
          setSearchParams({}, { replace: true });
        }
        return;
      }

      if (stripeRefresh) {
        setReturnBanner("refresh");
        if (isActive) {
          setSearchParams({}, { replace: true });
        }
      }
    };

    run();

    return () => {
      isActive = false;
    };
  }, [refresh, setSearchParams, setUser, stripeRefresh, stripeReturn, syncStripeStatus]);

  const handleConnect = async () => {
    setLoading(true);
    setError(null);
    try {
      // Stripe live mode requires HTTPS return URLs — use the configured public
      // URL so local development doesn't send http://localhost to Stripe.
      const base = (
        process.env.REACT_APP_PUBLIC_URL ||
        process.env.REACT_APP_FEUD_APP_URL ||
        window.location.origin
      ).replace(/\/$/, "");
      const response = await paymentStripeConnectOnboardingPOST({
        data: {
          return_url: `${base}/settings/payout?stripe_return=1`,
          refresh_url: `${base}/settings/payout?stripe_refresh=1`,
        },
      });
      const url = String(response?.url || "").trim();
      if (!url) throw new Error("No onboarding URL returned. Please try again or contact support.");
      window.location.href = url;
    } catch (err) {
      setError(err);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-8">

        {/* Page header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Payout Setup</h1>
            <p className="mt-1 text-sm text-gray-500">
              Connect your Stripe account to receive payouts from your feuds.
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${payoutStatusDetails.styleClass}`}
          >
            {payoutStatusDetails.label}
          </span>
        </div>

        {/* Return banners */}
        {returnBanner === "success" && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800">
            <svg className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-semibold">Stripe onboarding submitted</p>
              <p className="mt-0.5 text-emerald-700">Your details have been received by Stripe. It may take a few minutes for your payout status to update.</p>
            </div>
          </div>
        )}

        {returnBanner === "refresh" && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800">
            <svg className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-semibold">Onboarding link expired</p>
              <p className="mt-0.5 text-amber-700">Your Stripe Connect link has expired. Click the button below to generate a new one.</p>
            </div>
          </div>
        )}

        {/* Main card */}
        <div className="mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white shadow-sm">
          {/* Card header */}
          <div className="border-b border-gray-100 px-6 py-5">
            <div className="flex items-center gap-3">
              <StatusIcon ready={payoutReady} pending={payoutConnected && !payoutReady} />
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {payoutReady
                    ? "Stripe account connected"
                    : payoutConnected
                    ? "Stripe account pending approval"
                    : "Stripe account not connected"}
                </p>
                <p className="text-xs text-gray-500">
                  {payoutReady
                    ? "You are ready to receive payouts from your feuds."
                    : payoutConnected
                    ? "Your Stripe account is connected. Finish onboarding to activate payouts."
                    : "You must connect Stripe before you can publish feuds."}
                </p>
              </div>
            </div>
          </div>

          {/* Card body */}
          <div className="px-6 py-6 space-y-5">
            {/* Stripe branding strip */}
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
              <StripeLogo className="h-5 w-auto text-[#635bff]" />
              <span className="text-xs text-gray-500">
                Powered by Stripe Connect — industry-standard payout infrastructure.
              </span>
            </div>

            <p className="text-sm text-gray-600 leading-relaxed">
              Feud uses <span className="font-medium text-gray-800">Stripe Connect</span> to securely route winnings to sellers. Clicking the button below will redirect you to Stripe's onboarding flow, where you'll provide your banking and identity details. Once approved by Stripe, payouts will be sent directly to your account.
            </p>

            {/* What to expect */}
            <ul className="space-y-2 text-sm text-gray-600">
              {[
                "Personal or business identity verification",
                "Bank account or debit card for payouts",
                "Typically takes 2–5 minutes to complete",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>

            {error && (
              <ErrorAlert error={error} />
            )}

            {/* CTA */}
            <button
              type="button"
              onClick={handleConnect}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Redirecting to Stripe…
                </>
              ) : (
                <>
                  <StripeLogo className="h-4 w-auto text-white" />
                  {payoutReady ? "Update Stripe account" : payoutConnected ? "Continue Stripe onboarding" : "Connect with Stripe"}
                </>
              )}
            </button>

            <p className="text-center text-xs text-gray-400">
              You will be redirected to Stripe and returned here when finished.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}

