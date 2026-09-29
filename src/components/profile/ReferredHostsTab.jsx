import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { ErrorAlert } from "../ErrorAlert";
import { Loading } from "../Loading";
import { hostReferralsGet } from "../../api/feudMarketplaceService";
import resolveImageUrl from "../../lib/resolveImageUrl";

// Amounts arrive in cents with their currency: an estimate in USD before payouts
// are live, then recorded earnings in the settlement currency (CAD)
const formatMoney = (cents, currency) =>
  ((Number(cents) || 0) / 100).toLocaleString("en-US", {
    style: "currency",
    currency: String(currency || "usd").toUpperCase(),
  });

const formatDate = (value) => {
  const ms = Number(value);
  const date = new Date(Number.isFinite(ms) && ms > 0 ? ms : value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

function StatusBadge({ status, hasSale }) {
  if (!hasSale) {
    return <span className="text-xs text-gray-400">—</span>;
  }
  if (status === "paid") {
    return (
      <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
        Paid
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
      Incoming
    </span>
  );
}

// Referrals tab on the host dashboard: every host who signed up with this
// host's code, and the 5% earned from their first revenue feud.
export default function ReferredHostsTab() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    hostReferralsGet()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorAlert error={error} />;
  if (!data) return <Loading />;

  const items = Array.isArray(data.items) ? data.items : [];

  if (items.length === 0) {
    return (
      <div className="rounded-xl bg-white px-6 py-8 text-center text-sm text-gray-600 shadow-sm">
        <Users className="mx-auto mb-2 h-6 w-6 text-gray-400" />
        <p className="text-base text-gray-800">No referred hosts yet.</p>
        <p className="mt-1">Share your referral code above. Hosts who sign up with it will appear here.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div className="text-sm font-semibold text-gray-900">
          {items.length} referred {items.length === 1 ? "host" : "hosts"}
        </div>
        <div className="text-sm text-gray-600">
          Total earned: <span className="font-bold text-gray-900">{formatMoney(data.total_earnings_cents, data.currency)}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-gray-50 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-2">Host</th>
              <th className="px-4 py-2">First feud</th>
              <th className="px-4 py-2 text-right">Your 5%</th>
              <th className="px-4 py-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((row) => {
              const avatar = row.profile_picture ? resolveImageUrl(row.profile_picture) : null;
              const hasSale = row.first_feud_id != null;
              return (
                <tr key={row.user_id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gray-100">
                        {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-gray-900">@{row.username}</div>
                        <div className="text-xs text-gray-500">Joined {formatDate(row.joined_at)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {hasSale ? (
                      <Link
                        to={`/feud/${row.first_feud_slug || row.first_feud_id}`}
                        className="line-clamp-1 text-orange-600 hover:underline"
                      >
                        {row.first_feud_title || "Untitled feud"}
                      </Link>
                    ) : (
                      <span className="text-gray-400">No sales yet</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900">{formatMoney(row.earnings_cents, row.currency || data.currency)}</td>
                  <td className="px-4 py-3 text-right">
                    <StatusBadge status={row.payout_status} hasSale={hasSale} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
