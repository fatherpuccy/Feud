import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGetByRef, feudGetWinnerList, orderGetByFeud, uploadFile } from "../api/feudMarketplaceService";
import { ordersConfirmReceiptGET, ordersConfirmReceiptPOST, ordersOpenDisputePOST } from "../api/ordersService";

const isReceiptConfirmed = (feud, winner) => {
  const flags = [
    feud?.winner_receipt_confirmed,
    feud?.winner_confirmed_receipt,
    feud?.receipt_confirmed,
    feud?.receipt_confirmed_at,
    feud?.winner_receipt_confirmed_at,
    feud?.winner_confirmed_receipt_at,
    winner?.winner_receipt_confirmed,
    winner?.winner_confirmed_receipt,
    winner?.receipt_confirmed,
    winner?.receipt_confirmed_at,
    winner?.winner_receipt_confirmed_at,
    winner?.winner_confirmed_receipt_at,
  ];
  return flags.some(Boolean);
};

const normalizeOrderPayload = (source) => {
  if (!source) return null;
  return source?.data?.order || source?.order?.data || source?.order || source?.data || source?.result || source;
};

const getOrderState = (source) => {
  const payload = normalizeOrderPayload(source);
  if (!payload) return null;
  const confirmedAt =
    payload?.confirmed_at ||
    payload?.receipt_confirmed_at ||
    payload?.winner_receipt_confirmed_at ||
    payload?.winner_confirmed_receipt_at ||
    payload?.confirmedAt ||
    payload?.receiptConfirmedAt;
  const disputeOpenedAt =
    payload?.dispute_opened_at ||
    payload?.disputed_at ||
    payload?.dispute_at ||
    payload?.disputeOpenedAt;
  const status = payload?.status || payload?.order_status || payload?.orderStatus || "";
  return { confirmedAt, disputeOpenedAt, status };
};

export default function FeudConfirm() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const [feud, setFeud] = useState(null);
  const [winnerInfo, setWinnerInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputePhotos, setDisputePhotos] = useState([]);
  const [disputePreviews, setDisputePreviews] = useState([]);
  const [disputeNature, setDisputeNature] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [disputed, setDisputed] = useState(false);
  const token = useMemo(() => (searchParams.get("token") || "").trim(), [searchParams]);
  const tokenMissing = token.length === 0;
  const displayError = error || (tokenMissing ? new Error("Invalid or missing confirmation link.") : null);
  const winnerName = useMemo(() => {
    if (winnerInfo?.full_name) return winnerInfo.full_name;
    if (!feud) return "the winner";
    return (
      feud.winner_full_name ||
      feud.winner_name ||
      feud.winner?.full_name ||
      feud.winner_username ||
      (feud.winner_user_id != null ? `User #${feud.winner_user_id}` : "the winner")
    );
  }, [feud, winnerInfo]);
  const itemTitle = feud?.title || "the item";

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

  useEffect(() => {
    let cancelled = false;
    async function loadWinner() {
      if (!feud || !feud.winner_feud_player_id) {
        if (!cancelled) setWinnerInfo(null);
        return;
      }
      try {
        const winners = await feudGetWinnerList();
        const match = Array.isArray(winners)
          ? winners.find(
              (w) =>
                String(w?.feud_player_id ?? "") === String(feud.winner_feud_player_id) ||
                (feud.id != null && String(w?.feud_id ?? "") === String(feud.id))
            )
          : null;
        if (!cancelled) setWinnerInfo(match || null);
      } catch (_) {
        if (!cancelled) setWinnerInfo(null);
      }
    }
    loadWinner();
    return () => {
      cancelled = true;
    };
  }, [feud]);

  useEffect(() => {
    const previews = disputePhotos.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setDisputePreviews(previews);
    return () => previews.forEach((p) => URL.revokeObjectURL(p.url));
  }, [disputePhotos]);

  useEffect(() => {
    if (confirmed || disputed) return;
    if (isReceiptConfirmed(feud, winnerInfo)) {
      setConfirmed(true);
      setDisputed(false);
      setSuccess("Receipt confirmed. The seller payout will be released.");
    }
  }, [feud, winnerInfo, confirmed, disputed]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    async function fetchOrderStatus() {
      try {
        const res = await ordersConfirmReceiptGET({ query: { token } });
        if (cancelled) return;
        const state = getOrderState(res);
        if (!state) return;
        const normalizedStatus = String(state.status || "").toLowerCase();
        const isDispute = Boolean(state.disputeOpenedAt) || normalizedStatus === "disputed";
        const isConfirm = Boolean(state.confirmedAt) || normalizedStatus === "released";
        if (isDispute) {
          setDisputed(true);
          setConfirmed(false);
          setSuccess("A dispute has been opened for this order.");
        } else if (isConfirm) {
          setConfirmed(true);
          setDisputed(false);
          setSuccess("Receipt confirmed. The seller payout will be released.");
        }
      } catch (_) {
        // If status cannot be fetched, leave existing UI state unchanged.
      }
    }
    fetchOrderStatus();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!feud?.id) return;
    let cancelled = false;
    async function fetchOrderByFeud() {
      try {
        const res = await orderGetByFeud(feud.id);
        if (cancelled) return;
        const state = getOrderState(res);
        if (!state) return;
        const normalizedStatus = String(state.status || "").toLowerCase();
        const isDispute = Boolean(state.disputeOpenedAt) || normalizedStatus === "disputed";
        const isConfirm = Boolean(state.confirmedAt) || normalizedStatus === "released";
        if (isDispute) {
          setDisputed(true);
          setConfirmed(false);
          setSuccess("A dispute has been opened for this order.");
        } else if (isConfirm) {
          setConfirmed(true);
          setDisputed(false);
          setSuccess("Receipt confirmed. The seller payout will be released.");
        }
      } catch (_) {
        // ignore: may require auth or not exist for this feud
      }
    }
    fetchOrderByFeud();
    return () => {
      cancelled = true;
    };
  }, [feud?.id]);

  const handlePhotoChange = (event) => {
    const next = Array.from(event.target.files || []);
    if (!next.length) return;
    setDisputePhotos((prev) => [...prev, ...next]);
    event.target.value = "";
  };

  const removePhoto = (index) => {
    setDisputePhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConfirm = async () => {
    if (!token) {
      setError(new Error("Invalid or missing confirmation link."));
      return;
    }
    setWorking(true);
    setError(null);
    setSuccess("");
    try {
      const fullName = winnerName?.toString()?.trim() || "";
      await ordersConfirmReceiptPOST({
        token,
        full_name: fullName,
      });
      setConfirmed(true);
      setDisputed(false);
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
      let itemPicture = null;
      if (disputePhotos[0]) {
        const file = disputePhotos[0];
        const uploadRes = await uploadFile(file);
        itemPicture = uploadRes?.path ? uploadRes : uploadRes?.data?.path ? uploadRes.data : uploadRes;
        if (!itemPicture?.path) {
          throw new Error("Unable to upload dispute photo.");
        }
        if (!itemPicture.type) {
          itemPicture = { ...itemPicture, type: itemPicture.mime || file.type || "image/*" };
        }
      }
      const payload = {
        description: disputeReason.trim(),
        dispute_nature: disputeNature,
        winner_feud_player_id: feud?.winner_feud_player_id,
        token,
      };
      if (itemPicture) {
        payload.item_picture = itemPicture;
      }
      await ordersOpenDisputePOST(payload);
      setSuccess("Dispute submitted. An admin will review and follow up.");
      setDisputeReason("");
      setDisputePhotos([]);
      setDisputeNature(null);
      setDisputed(true);
      setConfirmed(false);
    } catch (err) {
      setError(err);
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {displayError && <div className="mt-6"><ErrorAlert error={displayError} /></div>}
        {loading && <Loading />}

        {!loading && feud && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4">
              <div className="rounded-xl border border-gray-200 p-4">
                <div className="text-sm font-semibold text-gray-900">Confirm receipt</div>
                <p className="mt-2 text-sm text-gray-600">
                  I, <span className="font-semibold text-gray-900">{winnerName}</span>, confirm receipt of the item "<span className="font-semibold text-gray-900">{itemTitle}</span>".
                </p>
                {disputed ? (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700">
                    <svg
                      className="h-4 w-4 text-red-600"
                      viewBox="0 0 20 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        d="M10 4.16663V10.4166M10 14.1666H10.0083M18.3333 9.99996C18.3333 14.6023 14.6023 18.3333 10 18.3333C5.39763 18.3333 1.66663 14.6023 1.66663 9.99996C1.66663 5.39759 5.39763 1.66663 10 1.66663C14.6023 1.66663 18.3333 5.39759 18.3333 9.99996Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>Dispute opened</span>
                  </div>
                ) : confirmed ? (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                    <svg
                      className="h-4 w-4 text-emerald-600"
                      viewBox="0 0 20 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        d="M16.6667 5.83331L8.12508 14.375L3.33341 9.58331"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>Thank you!</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={working || !token}
                    className="mt-4 inline-flex items-center rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                  >
                    {working ? "Confirming..." : "Confirm receipt"}
                  </button>
                )}
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <button
                    type="button"
                    onClick={() => setDisputeOpen((open) => !open)}
                    disabled={confirmed || disputed}
                    className="flex w-full items-center justify-between text-left text-sm font-semibold text-gray-900 disabled:opacity-60"
                  >
                    <span>Open a dispute</span>
                    <span className="text-gray-400">{disputeOpen ? "-" : "+"}</span>
                  </button>

                  {disputeOpen && (
                    <>
                      <p className="mt-2 text-sm text-gray-600">
                        If the item never arrives or is not as described, submit a dispute. Admins can refund all entrants.
                      </p>
                      <div className="mt-3 space-y-2 text-sm text-gray-700">
                        <label className="flex items-start gap-2">
                          <input
                            type="radio"
                            name="dispute_nature"
                            value="not_arrived_after_eta"
                            checked={disputeNature === "not_arrived_after_eta"}
                            onChange={() => setDisputeNature("not_arrived_after_eta")}
                            className="mt-1"
                          />
                          <span>Item didn't arrive after estimated delivery date</span>
                        </label>
                        <label className="flex items-start gap-2">
                          <input
                            type="radio"
                            name="dispute_nature"
                            value="arrived_damaged"
                            checked={disputeNature === "arrived_damaged"}
                            onChange={() => setDisputeNature("arrived_damaged")}
                            className="mt-1"
                          />
                          <span>Item arrived but is damaged</span>
                        </label>
                        <label className="flex items-start gap-2">
                          <input
                            type="radio"
                            name="dispute_nature"
                            value="arrived_different_from_pictures"
                            checked={disputeNature === "arrived_different_from_pictures"}
                            onChange={() => setDisputeNature("arrived_different_from_pictures")}
                            className="mt-1"
                          />
                          <span>Item arrived but is different from pictures</span>
                        </label>
                        <label className="flex items-start gap-2">
                          <input
                            type="radio"
                            name="dispute_nature"
                            value="other"
                            checked={disputeNature === "other"}
                            onChange={() => setDisputeNature("other")}
                            className="mt-1"
                          />
                          <span>Other</span>
                        </label>
                      </div>
                      <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Add photos (optional)
                      </label>
                      <div className="mt-2 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-400 text-xl">📷</div>
                          <div className="flex-1">
                            <div className="text-sm font-semibold text-gray-900">Upload evidence</div>
                            <div className="text-xs text-gray-600">Add clear photos of damage or mismatched items.</div>
                          </div>
                          <label className="inline-flex items-center rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-white cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={handlePhotoChange}
                              className="hidden"
                            />
                            Upload
                          </label>
                        </div>
                        {disputePreviews.length > 0 && (
                          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {disputePreviews.map((preview, idx) => (
                              <div key={preview.url} className="relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                                <img src={preview.url} alt={`upload-${idx}`} className="h-28 w-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => removePhoto(idx)}
                                  className="absolute top-2 right-2 rounded-full bg-white/80 px-2 py-1 text-xs font-semibold text-gray-700 shadow hover:bg-white"
                                >
                                  Remove
                                </button>
                                <div className="px-3 py-2 text-[11px] text-gray-600 truncate" title={preview.file.name}>
                                  {preview.file.name}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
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
                  )}
                </div>
              </div>

            {success && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {success}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
