import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGetByRef, feudOpenDispute } from "../api/feudMarketplaceService";
import { ordersConfirmReceiptPOST } from "../api/ordersService";
import { useAuth } from "../hooks/useAuth";

const statusLabel = (status) => {
  if (!status) return "Unknown";
  return status.replace(/_/g, " ");
};

export default function FeudConfirm() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [feud, setFeud] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const token = useMemo(() => (searchParams.get("token") || "").trim(), [searchParams]);
  const tokenMissing = token.length === 0;
  const displayError = error || (tokenMissing ? new Error("Invalid or missing confirmation link.") : null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await feudGetByRef(slug);
        if (!cancelled) setFeud(data);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleConfirm = async () => {
    if (!token) {
      setError(new Error("Invalid or missing confirmation link."));
      return;
    }
    setWorking(true);
    setError(null);
    setSuccess("");
    try {
      await ordersConfirmReceiptPOST({}, { query: { token } });
      setSuccess("Receipt confirmed. The seller payout will be released.");
    } catch (err) {
      setError(err);
    } finally {
      setWorking(false);
    }
  };

  const handleDispute = async () => {
    if (!disputeReason.trim()) return;
    setWorking(true);
    setError(null);
    setSuccess("");
    try {
      await feudOpenDispute(slug, { reason: disputeReason.trim() });
      setSuccess("Dispute submitted. An admin will review and follow up.");
      setDisputeReason("");
    } catch (err) {
      setError(err);
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 text-sm text-gray-500">
        <Link to={`/feud/${slug}`} className="hover:text-orange-600">Feud</Link>
        <span>/</span>
        <span>Confirm receipt</span>
      </div>

      {displayError && <div className="mt-6"><ErrorAlert error={displayError} /></div>}
      {loading && <Loading />}

      {!loading && feud && (
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Winner confirmation</div>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900">{feud.title}</h1>
          <p className="mt-2 text-sm text-gray-600">
            Confirm receipt when your item is delivered. If delivery fails, open a dispute for admin review.
          </p>

          <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-500">
            <span>Status: {statusLabel(feud.status)}</span>
            <span>Winner: User #{feud.winner_user_id ?? "--"}</span>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1fr]">
              <div className="rounded-xl border border-gray-200 p-4">
                <div className="text-sm font-semibold text-gray-900">Confirm receipt</div>
                <p className="mt-2 text-sm text-gray-600">
                  Confirm once the item arrives and you accept delivery. This releases 94% of the entry fees to the seller.
                </p>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={working || !token}
                  className="mt-4 inline-flex items-center rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                >
                  {working ? "Confirming..." : "Confirm receipt"}
                </button>
              </div>

              <div className="rounded-xl border border-gray-200 p-4">
                <div className="text-sm font-semibold text-gray-900">Open a dispute</div>
                <p className="mt-2 text-sm text-gray-600">
                  If the item never arrives or is not as described, submit a dispute. Admins can refund all entrants.
                </p>
                {user ? (
                  <>
                    <textarea
                      rows={3}
                      value={disputeReason}
                      onChange={(event) => setDisputeReason(event.target.value)}
                      placeholder="Explain the issue..."
                      className="mt-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleDispute}
                      disabled={working || !disputeReason.trim()}
                      className="mt-3 inline-flex items-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-white disabled:opacity-60"
                    >
                      Submit dispute
                    </button>
                  </>
                ) : (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Log in to open a dispute.
                  </div>
                )}
              </div>
            </div>

          {success && (
            <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {success}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
