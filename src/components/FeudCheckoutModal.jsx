import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { ErrorAlert } from "./ErrorAlert";
import { paymentPaymentCheckoutPOST } from "../api/paymentService";
import { formatMoney, normalizeCurrency } from "../lib/money";

const stripePromise = loadStripe(
  (() => {
    const liveKey = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || "pk_live_QguvhWkzvUZGbJ0X0LXhDZC300N4ItPd2j";
    const testKey = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY_TEST || process.env.REACT_APP_STRIPE_TEST_KEY;
    const isSecure =
      typeof window !== "undefined" &&
      (window.location.protocol === "https:" || window.location.hostname === "localhost");
    return !isSecure && testKey ? testKey : liveKey;
  })()
);

function FeudPaymentSheet({ clientSecret, onSuccess, onCancel, amountLabel = "Pay" }) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || submitting) return;
    setSubmitting(true);
    setMessage(null);
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href },
      redirect: "if_required",
    });
    if (error) {
      setMessage(error.message || "Payment failed. Please try again.");
      setSubmitting(false);
      return;
    }
    const status = paymentIntent?.status;
    if (status === "succeeded" || status === "processing") {
      onSuccess?.();
    } else {
      setMessage("Additional authentication is required to finish payment.");
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement options={{ layout: "tabs" }} />
      {message && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md p-2">
          {message}
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="flex-1 border border-gray-300 text-gray-700 rounded-md py-2 hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || submitting}
          className="flex-1 bg-orange-600 text-white rounded-md py-2 hover:bg-orange-700 disabled:opacity-50"
        >
          {submitting ? "Processing..." : amountLabel}
        </button>
      </div>
    </form>
  );
}

export default function FeudCheckoutModal({
  open,
  onClose,
  feudId,
  onPurchased,
  entryFee,
  entryFeeCurrency,
  registrationDetails,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [clientSecret, setClientSecret] = useState(null);
  const [showStripeSheet, setShowStripeSheet] = useState(false);

  const entryFeeValue = useMemo(() => {
    const n = Number(entryFee);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [entryFee]);

  const currency = useMemo(() => normalizeCurrency(entryFeeCurrency || "usd"), [entryFeeCurrency]);
  const entryFeeLabel = useMemo(() => {
    if (!Number.isFinite(entryFeeValue)) return null;
    return formatMoney(entryFeeValue, currency);
  }, [currency, entryFeeValue]);

  const payLabel = useMemo(() => (entryFeeLabel ? `Pay ${entryFeeLabel}` : "Pay"), [entryFeeLabel]);

  useEffect(() => {
    if (open) {
      setLoading(false);
      setError(null);
      setClientSecret(null);
      setShowStripeSheet(false);
    }
  }, [open, feudId]);

  const stripeOptions = useMemo(
    () => (clientSecret ? { clientSecret, appearance: { theme: "stripe" } } : null),
    [clientSecret]
  );

  const handleCheckout = async () => {
    if (!entryFeeValue) {
      setError(new Error("Entry fee is unavailable. Please reload the page and try again."));
      return;
    }
    // For post-registration purchases, we only need player_id (player already created)
    if (!registrationDetails?.player_id) {
      if (
        !registrationDetails ||
        !registrationDetails.name ||
        !registrationDetails.email ||
        !registrationDetails.address ||
        !registrationDetails.phone ||
        !registrationDetails.username
      ) {
        setError(new Error("Please complete registration details before checkout."));
        return;
      }
    }
    setLoading(true);
    setError(null);
    try {
      const res = await paymentPaymentCheckoutPOST({
        data: {
          feud_id: Number(feudId),
          feud_player_id: registrationDetails.player_id ? Number(registrationDetails.player_id) : undefined,
          full_name: registrationDetails.name,
          email: registrationDetails.email,
          address: registrationDetails.address,
          phone: registrationDetails.phone,
          username: registrationDetails.username,
          referral_code: registrationDetails.referral_code,
        },
      });
      const clientSecretValue =
        res?.client_secret ||
        res?.clientSecret ||
        res?.data?.client_secret ||
        res?.response?.client_secret;
      if (clientSecretValue) {
        setClientSecret(clientSecretValue);
        setShowStripeSheet(true);
      } else {
        const apiMessage = res?.message || res?.error || res?.detail;
        throw new Error(apiMessage || "Unable to start checkout. Please try again.");
      }
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px]"
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <div className="h-full bg-white/70 backdrop-blur-md border-l border-white/40 shadow-xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Buy Attempt</h3>
                <button className="text-gray-500 hover:text-gray-700" onClick={onClose}>Close</button>
              </div>

              <div className="mt-4 space-y-3">
                {error && <ErrorAlert error={error} />}
                <p className="text-gray-700">
                  {entryFeeLabel ? `Pay ${entryFeeLabel} for one game attempt.` : "Entry fee unavailable."}
                </p>
                <button
                  onClick={handleCheckout}
                  disabled={loading || !entryFeeValue}
                  className="w-full bg-orange-600 text-white py-2 rounded-md hover:bg-orange-700 disabled:opacity-50"
                >
                  {loading ? "Preparing checkout..." : payLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {open && showStripeSheet && clientSecret && stripeOptions && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => !loading && setShowStripeSheet(false)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm text-gray-500">Secure checkout</p>
                <h4 className="text-xl font-semibold text-gray-900">Pay with card</h4>
              </div>
              <button
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setShowStripeSheet(false)}
                disabled={loading}
              >
                Close
              </button>
            </div>
            <Elements stripe={stripePromise} options={stripeOptions}>
              <FeudPaymentSheet
                clientSecret={clientSecret}
                amountLabel={payLabel}
                onSuccess={() => {
                  setShowStripeSheet(false);
                  onPurchased?.(feudId);
                }}
                onCancel={() => setShowStripeSheet(false)}
              />
            </Elements>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
