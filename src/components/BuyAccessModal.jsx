import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "./ErrorAlert";
import { paymentPaymentCheckoutPOST } from "../api/paymentService";

export default function BuyAccessModal({ open, onClose, gameId, onPurchased }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(false);
      setError(null);
      setDone(false);
    }
  }, [open, gameId]);

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await paymentPaymentCheckoutPOST({ data: { feud_id: Number(gameId) } });
      const redirectUrl =
        res?.redirect_url ||
        res?.redirectUrl ||
        res?.data?.redirect_url ||
        res?.url;
      if (redirectUrl) {
        window.location.href = redirectUrl;
      } else {
        const apiMessage = res?.message || res?.error || res?.detail;
        throw new Error(apiMessage || "Unable to start card checkout. Please try again.");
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
                <h3 className="text-xl font-semibold text-gray-900">Buy Access</h3>
                <button className="text-gray-500 hover:text-gray-700" onClick={onClose}>Close</button>
              </div>

              <div className="mt-4 space-y-3">
                {error && <ErrorAlert error={error} />}
                {!done ? (
                  <>
                    <p className="text-gray-700">Complete your purchase for Game #{gameId}.</p>
                    {loading && (
                      <p className="text-sm text-gray-500">Redirecting to secure checkout...</p>
                    )}
                    <button onClick={handleCheckout} disabled={loading} className="w-full bg-primary-600 text-white py-2 rounded-md hover:bg-primary-700 disabled:opacity-50">
                      {loading ? "Redirecting..." : "Pay with Card"}
                    </button>
                    <p className="text-sm text-gray-600 text-center">Want free attempts? Refer friends after your first run!</p>
                  </>
                ) : (
                  <div className="rounded-md bg-primary-50 border border-primary-200 p-3 text-primary-800">
                    Access granted! You are now ready to play.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
