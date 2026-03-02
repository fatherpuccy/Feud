import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "./ErrorAlert";
import { paymentPaymentCheckoutPOST } from "../api/paymentService";
import { formatMoney, normalizeCurrency } from "../lib/money";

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
    }
  }, [open, feudId]);

  const handleCheckout = async () => {
    if (!entryFeeValue) {
      setError(new Error("Entry fee is unavailable. Please reload the page and try again."));
      return;
    }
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
      const redirectUrl =
        res?.redirect_url ||
        res?.redirectUrl ||
        res?.data?.redirect_url ||
        res?.url;
      if (redirectUrl) {
        window.location.href = redirectUrl;
      } else {
        const apiMessage = res?.message || res?.error || res?.detail;
        throw new Error(apiMessage || "Unable to start checkout. Please try again.");
      }
    } catch (e) {
      setError(e);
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
                {loading && (
                  <p className="text-sm text-gray-500">Redirecting to secure checkout...</p>
                )}
                <button
                  onClick={handleCheckout}
                  disabled={loading || !entryFeeValue}
                  className="w-full bg-black text-white py-2 rounded-none hover:bg-neutral-900 disabled:opacity-50"
                >
                  {loading ? "Redirecting..." : payLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
