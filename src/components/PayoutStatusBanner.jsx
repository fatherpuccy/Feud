import { Link } from "react-router-dom";
import {
  getPayoutSetupRoute,
  getSellerPayoutStatusDetails,
  isSellerPayoutReady,
} from "../lib/payoutSetup";

export function PayoutStatusBanner({ user, className = "" }) {
  const payoutReady = isSellerPayoutReady(user);
  const payoutStatusDetails = getSellerPayoutStatusDetails(user);
  const payoutSetupRoute = getPayoutSetupRoute();

  return (
    <div
      className={`border px-3 py-1.5 ${payoutReady ? "border-emerald-200 bg-emerald-50" : "border-yellow-300 bg-yellow-50"} ${className}`.trim()}
    >
      <div
        className={`flex items-center justify-center gap-2 overflow-x-auto whitespace-nowrap text-center text-xs sm:text-sm ${payoutReady ? "text-emerald-900" : "text-yellow-900"}`}
      >
        <span className="font-semibold">Payout status: {payoutStatusDetails.label}.</span>
        <span>
          {payoutReady
            ? "Your payout destination is configured."
            : "Payout setup is required before publishing feuds."}
        </span>
        {!payoutReady && (
          <Link
            to={payoutSetupRoute}
            className="font-semibold text-red-600 underline decoration-red-600 underline-offset-2 hover:text-red-700"
          >
            Set up payout
          </Link>
        )}
      </div>
    </div>
  );
}
