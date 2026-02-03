import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGetList } from "../api/feudMarketplaceService";
import { useAuth } from "../hooks/useAuth";
import { formatMoney, normalizeCurrency } from "../lib/money";

const formatDateTime = (value) => {
  if (!value) return "TBA";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d.toLocaleString();
};

export default function SellerDashboard({ embedded = false }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const statusOptions = [
    "all",
    "active",
      "completed",
      "cancelled",
    "disputed",
    "refunded",
  ];

  const statusStyles = {
    active: "bg-green-100 text-green-700",
      completed: "bg-emerald-100 text-emerald-700",
      cancelled: "bg-red-100 text-red-700",
    disputed: "bg-orange-100 text-orange-700",
    refunded: "bg-rose-100 text-rose-700",
    unknown: "bg-white text-gray-700",
  };

  const payoutStyles = {
    pending: "bg-white text-gray-700",
    on_hold: "bg-amber-100 text-amber-700",
    released: "bg-emerald-100 text-emerald-700",
    refunded: "bg-rose-100 text-rose-700",
    failed: "bg-red-100 text-red-700",
  };

  const toLabel = (value) => {
    if (!value) return "Unknown";
    return value.replace(/_/g, " ");
  };

  const resolvePayoutStatus = (feud) => {
    const direct = feud?.payout_status || feud?.payout?.status;
    if (direct) return direct;
    if (feud?.status === "completed") return "released";
    if (feud?.status === "refunded") return "refunded";
      if (feud?.status === "cancelled") return "on_hold";
    return "pending";
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user?.id) {
        setItems([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await feudGetList({ user_id: user.id, page: 1, per_page: 100 });
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setItems(list);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const filteredItems = items.filter((feud) => {
    const matchStatus = statusFilter === "all" || feud.status === statusFilter;
    const title = `${feud.title || ""}`.toLowerCase();
    const matchSearch = !searchTerm.trim() || title.includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  const addCurrencyValue = (map, currency, amount) => {
    if (!currency) return;
    const safeAmount = Number(amount) || 0;
    if (!Number.isFinite(safeAmount) || safeAmount === 0) return;
    const existing = map[currency] || 0;
    map[currency] = existing + safeAmount;
  };

  const totals = items.reduce(
    (acc, feud) => {
      const payout = resolvePayoutStatus(feud);
      if (feud.status === "active") acc.active += 1;
      if (feud.status === "completed") acc.completed += 1;
      if (payout === "pending" || payout === "on_hold") acc.pendingPayout += 1;
      if (payout === "released") acc.released += 1;

      const currency = normalizeCurrency(feud?.payout?.currency || feud?.entry_fee_currency || "usd");
      const grossAmount = Number(feud.total_collected ?? feud.total_collected_usd ?? 0) || 0;
      const platformAmount =
        Number(feud.platform_fee ?? feud.platform_fee_usd ?? feud.payout?.platform_fee ?? feud.payout?.platform_fee_usd ?? 0) || 0;
      const sellerAmount =
        Number(feud.seller_amount ?? feud.seller_amount_usd ?? feud.payout?.seller_amount ?? feud.payout?.seller_amount_usd ?? 0) || 0;

      addCurrencyValue(acc.gross, currency, grossAmount);
      addCurrencyValue(acc.platformFees, currency, platformAmount);
      addCurrencyValue(acc.sellerNet, currency, sellerAmount);
      return acc;
    },
    {
      active: 0,
      completed: 0,
      pendingPayout: 0,
      released: 0,
      gross: {},
      platformFees: {},
      sellerNet: {},
    }
  );

  const renderCurrencyTotals = (totalsMap) => {
    const entries = Object.entries(totalsMap || {}).filter(([, value]) => Number(value) !== 0);
    if (entries.length === 0) {
      return <div className="text-sm text-gray-500">—</div>;
    }
    return entries.map(([currency, value]) => (
      <div key={currency} className="text-sm text-gray-900">
        {formatMoney(value, currency)}
      </div>
    ));
  };

  const containerClass = embedded
    ? "w-full"
    : "max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10";

  return (
    <div className={containerClass}>
      {!embedded && (
        <>
          <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Seller</div>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">Seller Dashboard</h1>
          <p className="text-sm text-gray-600 mt-2">
            Track your feuds, their status, and payout readiness.
          </p>
        </>
      )}

      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {loading && <Loading />}

      {!loading && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-7">
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Total feuds</div>
              <div className="text-2xl font-semibold text-gray-900 mt-1">{items.length}</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Active</div>
              <div className="text-2xl font-semibold text-gray-900 mt-1">{totals.active}</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Pending payout</div>
              <div className="text-2xl font-semibold text-gray-900 mt-1">{totals.pendingPayout}</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Released</div>
              <div className="text-2xl font-semibold text-gray-900 mt-1">{totals.released}</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Total collected</div>
              <div className="mt-1">{renderCurrencyTotals(totals.gross)}</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Platform fees</div>
              <div className="mt-1">{renderCurrencyTotals(totals.platformFees)}</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div className="text-xs uppercase tracking-[0.2em] text-gray-500">Seller net</div>
              <div className="mt-1">{renderCurrencyTotals(totals.sellerNet)}</div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((status) => {
                const isActive = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      isActive ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-600 hover:border-orange-200"
                    }`}
                  >
                    {status === "all" ? "all" : toLabel(status)}
                  </button>
                );
              })}
            </div>
            <div className="relative w-full sm:w-64">
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by title"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-gray-200 bg-white">
            <div className="grid grid-cols-6 px-4 py-3 text-xs font-semibold text-gray-500 border-b">
            <div>Title</div>
            <div>Status</div>
            <div>Start</div>
            <div>End</div>
            <div>Entry</div>
            <div>Payout</div>
          </div>
          {filteredItems.length === 0 ? (
            <div className="p-4 text-sm text-gray-600">No feuds yet.</div>
          ) : (
            filteredItems.map((feud) => {
              const status = feud.status || "unknown";
              const payoutStatus = resolvePayoutStatus(feud);
              const feudPath = feud.slug || feud.id;
              return (
                <div key={feud.id} className="grid grid-cols-6 px-4 py-3 text-sm text-gray-900 border-b last:border-b-0">
                <div className="truncate">
                  <Link to={`/feud/${feudPath}`} className="text-orange-600 hover:underline">
                    {feud.title || "Untitled feud"}
                  </Link>
                </div>
                <div>
                  <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${statusStyles[status] || statusStyles.unknown}`}>
                    {toLabel(status)}
                  </span>
                </div>
                <div>{formatDateTime(feud.start_time)}</div>
                <div>{formatDateTime(feud.end_time)}</div>
                <div>
                  {formatMoney(feud.entry_fee_amount ?? 0, feud.entry_fee_currency || "usd")}
                </div>
                <div>
                  <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${payoutStyles[payoutStatus] || payoutStyles.pending}`}>
                    {toLabel(payoutStatus)}
                  </span>
                </div>
              </div>
              );
            })
          )}
        </div>
      </>
      )}

      <div className="mt-6">
        <Link to="/create" className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600">
          Create a Feud
        </Link>
      </div>
    </div>
  );
}
