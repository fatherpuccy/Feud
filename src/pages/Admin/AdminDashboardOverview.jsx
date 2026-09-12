import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Eye,
  Gamepad2,
  Globe,
  Layers,
  Percent,
  Receipt,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Target,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { useCountdown } from "../../hooks/useCountdown";
import { dialCodeFlag, dialCodeLabel } from "../../constants/phoneCountryCodes";

const adminBaseUrl =
  process.env.REACT_APP_XANO_ADMIN_MODERATION_BASE_URL ||
  process.env.REACT_APP_XANO_ADMIN_BASE_URL ||
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  "";

const AUTO_REFRESH_MS = 30000;
const PER_PAGE = 10;

function normalizeBase(url) {
  if (!url) return "";
  return String(url).replace(/\/$/, "");
}

function getAdminToken() {
  try {
    return localStorage.getItem("adminAuthToken");
  } catch (_) {
    return null;
  }
}

async function adminGet(path) {
  const token = getAdminToken();
  const res = await fetch(`${normalizeBase(adminBaseUrl)}${path}`, {
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
      Accept: "application/json",
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${res.status})`);
  }
  return data?.data ?? data;
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function formatCurrency(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "$0";
  if (Math.abs(n) >= 1000) return `$${compactFormatter.format(n)}`;
  return currencyFormatter.format(n);
}

function formatCompact(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return compactFormatter.format(n);
}

// Averages are small and comparative — compact notation would hide the decimal
// that actually distinguishes 1.4 attempts/player from 1.9.
function formatDecimal(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function formatPercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0%";
  return `${n >= 10 ? Math.round(n) : n.toFixed(1)}%`;
}

function sharePercent(part, whole) {
  const p = Number(part);
  const w = Number(whole);
  if (!Number.isFinite(p) || !Number.isFinite(w) || w <= 0) return 0;
  return (p / w) * 100;
}

const STATUS_STYLES = {
  active: { label: "Active", dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50", ring: "ring-emerald-200" },
  completed: { label: "Completed", dot: "bg-slate-400", text: "text-slate-700", bg: "bg-slate-50", ring: "ring-slate-200" },
  cancelled: { label: "Cancelled", dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50", ring: "ring-red-200" },
};

function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.completed;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style.bg} ${style.text} ${style.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

// KPI tile: single accent hue throughout (brand blue), identity carried by
// icon + label rather than per-tile color, per the platform's data-viz rules.
function StatTile({ icon: Icon, label, value, caption }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 text-primary-600">
          <Icon size={16} />
        </span>
      </div>
      <div className="mt-2 text-2xl font-semibold text-gray-900">{value}</div>
      {caption ? <div className="mt-1 text-xs text-gray-500">{caption}</div> : null}
    </div>
  );
}

// Time-left meter: fill severity ramps accent -> warning -> critical as the
// window narrows. Unfilled track is a lighter step of the same accent ramp.
function TimeLeftCell({ status, startTime, endTime }) {
  const countdown = useCountdown(status === "active" ? endTime : null);

  if (status !== "active") {
    return <span className="text-xs text-gray-400">{status === "cancelled" ? "—" : "Ended"}</span>;
  }
  if (!endTime) return <span className="text-xs text-gray-400">—</span>;

  const start = startTime ? Date.parse(startTime) : null;
  const end = Date.parse(endTime);
  const remaining = countdown.remaining ?? Math.max(0, end - Date.now());
  const totalWindow = start && Number.isFinite(start) ? Math.max(1, end - start) : null;
  const pct = totalWindow ? Math.min(100, Math.max(0, (remaining / totalWindow) * 100)) : null;

  const isCritical = remaining <= 5 * 60 * 1000;
  const isWarning = !isCritical && remaining <= 60 * 60 * 1000;
  const fillClass = isCritical ? "bg-red-500" : isWarning ? "bg-amber-500" : "bg-primary-500";
  const textClass = isCritical ? "text-red-600" : isWarning ? "text-amber-600" : "text-gray-700";

  return (
    <div className="min-w-[110px]">
      <div className={`text-xs font-medium tabular-nums ${textClass}`}>
        {countdown.done ? "Ending…" : countdown.text || "—"}
      </div>
      {pct != null && (
        <div className="mt-1 h-1.5 w-full rounded-full bg-primary-100">
          <div
            className={`h-1.5 rounded-full ${fillClass} transition-[width] duration-1000`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

// Compact horizontal-bar leaderboard. Single series -> single hue, no legend
// needed; value is direct-labeled at the bar's tip.
// A row may carry `hint` (hover tooltip with the exact figure) and the panel an
// optional `footer` — the geography panel uses both; the revenue/visitor boards
// pass neither and render exactly as before.
function Leaderboard({ title, icon: Icon, rows, formatValue, footer, emptyLabel = "No data yet." }) {
  const max = rows.reduce((m, r) => Math.max(m, r.value || 0), 0) || 1;
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Icon size={15} className="text-primary-600" />
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      </div>
      {rows.length === 0 ? (
        <div className="py-6 text-center text-xs text-gray-400">{emptyLabel}</div>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row, idx) => (
            <li key={row.id ?? idx} className="flex items-center gap-3" title={row.hint}>
              <span className="w-4 shrink-0 text-xs font-medium text-gray-400">{idx + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-medium text-gray-700">{row.label}</span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-gray-900">
                    {formatValue(row.value)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-primary-50">
                  <div
                    className="h-1.5 rounded-full bg-primary-500"
                    style={{ width: `${Math.max(4, (row.value / max) * 100)}%` }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {footer}
    </div>
  );
}

// Countries are ranked by player count with a long tail, so the list is capped
// and the remainder folded into one "Other" row rather than cycling more bars.
const GEO_VISIBLE_ROWS = 8;

function buildGeographyRows(geography) {
  const countries = Array.isArray(geography?.countries) ? geography.countries : [];
  const known = Number(geography?.known_players) || 0;
  const ranked = [...countries]
    .map((c) => ({ dialCode: c.dial_code, players: Number(c.players) || 0 }))
    .sort((a, b) => b.players - a.players);

  const share = (n) => (known > 0 ? ` · ${formatPercent((n / known) * 100)} of located players` : "");
  const head = ranked.slice(0, GEO_VISIBLE_ROWS).map((c) => {
    const flag = dialCodeFlag(c.dialCode);
    const name = dialCodeLabel(c.dialCode);
    return {
      id: c.dialCode,
      label: `${flag ? `${flag} ` : ""}${name} (${c.dialCode})`,
      value: c.players,
      hint: `${name} ${c.dialCode} — ${c.players} player${c.players === 1 ? "" : "s"}${share(c.players)}`,
    };
  });

  const tail = ranked.slice(GEO_VISIBLE_ROWS);
  if (tail.length > 0) {
    const rest = tail.reduce((sum, c) => sum + c.players, 0);
    head.push({
      id: "__other__",
      label: `Other (${tail.length} ${tail.length === 1 ? "country" : "countries"})`,
      value: rest,
      hint: tail.map((c) => `${dialCodeLabel(c.dialCode)}: ${c.players}`).join(", "),
    });
  }
  return head;
}

const STATUS_FILTERS = ["all", "active", "completed", "cancelled"];
const SORT_OPTIONS = [
  { value: "revenue_desc", label: "Highest revenue" },
  { value: "visitors_desc", label: "Most visitors" },
  { value: "ending_soon", label: "Ending soonest" },
  { value: "newest", label: "Newest" },
];

export default function AdminDashboardOverview() {
  const [summary, setSummary] = useState(null);
  const [feudsData, setFeudsData] = useState({ items: [], paging: { page: 1, per_page: PER_PAGE, total: 0 } });
  // "" = platform-wide. Any other value scopes the analytics sections to one feud.
  const [scopeFeudId, setScopeFeudId] = useState("");
  const [feudOptions, setFeudOptions] = useState([]);
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("revenue_desc");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const searchDebounce = useRef(null);

  useEffect(() => {
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);
    return () => clearTimeout(searchDebounce.current);
  }, [searchInput]);

  const load = useCallback(
    async ({ silent } = {}) => {
      if (!silent) setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({
          status,
          sort,
          page: String(page),
          per_page: String(PER_PAGE),
        });
        if (search) qs.set("search", search);

        // Only ever send a positive integer — an empty or non-numeric selection
        // must omit the param entirely rather than send feud_id=0 or feud_id=.
        const scopeId = Number.parseInt(scopeFeudId, 10);
        const summaryPath =
          Number.isFinite(scopeId) && scopeId > 0
            ? `/admin/dashboard/summary?feud_id=${scopeId}`
            : `/admin/dashboard/summary`;

        const [summaryData, feudsResult] = await Promise.all([
          adminGet(summaryPath),
          adminGet(`/admin/dashboard/feuds?${qs.toString()}`),
        ]);

        setSummary(summaryData);
        setFeudsData({
          items: Array.isArray(feudsResult?.items) ? feudsResult.items : [],
          paging: feudsResult?.paging || { page, per_page: PER_PAGE, total: feudsResult?.items?.length || 0 },
        });
        setLastUpdated(Date.now());
      } catch (err) {
        setError(err?.message || "Failed to load dashboard data.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [status, sort, page, search, scopeFeudId]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Loaded once and independent of the table's own filters — the scope picker
  // has to list every feud, not just the page currently shown below.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await adminGet(`/admin/dashboard/feuds?status=all&sort=newest&page=1&per_page=100`);
        if (!cancelled) setFeudOptions(Array.isArray(res?.items) ? res.items : []);
      } catch (_) {
        // Non-fatal: the picker just stays on "All feuds".
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => load({ silent: true }), AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const revenueLeaderboard = useMemo(() => {
    return [...feudsData.items]
      .sort((a, b) => (b.total_revenue ?? 0) - (a.total_revenue ?? 0))
      .slice(0, 6)
      .map((f) => ({ id: f.feud_id, label: f.title || "Untitled feud", value: Number(f.total_revenue) || 0 }));
  }, [feudsData.items]);

  const visitorLeaderboard = useMemo(() => {
    return [...feudsData.items]
      .sort((a, b) => (b.impressions_count ?? 0) - (a.impressions_count ?? 0))
      .slice(0, 6)
      .map((f) => ({ id: f.feud_id, label: f.title || "Untitled feud", value: Number(f.impressions_count) || 0 }));
  }, [feudsData.items]);

  const totalPages = Math.max(1, Math.ceil((feudsData.paging?.total || 0) / PER_PAGE));

  const isScoped = Boolean(scopeFeudId);
  const scopeTitle = summary?.scope?.feud_title;
  const geographyRows = useMemo(() => buildGeographyRows(summary?.geography), [summary]);
  const geoKnown = Number(summary?.geography?.known_players) || 0;
  const geoUnknown = Number(summary?.geography?.unknown_players) || 0;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900">
            {isScoped ? scopeTitle || "Feud analytics" : "Platform Overview"}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">
            {lastUpdated
              ? `Updated ${new Date(lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · refreshes every 30s`
              : "Loading…"}
          </p>
        </div>
        <select
          value={scopeFeudId}
          onChange={(e) => setScopeFeudId(e.target.value)}
          className="ml-auto max-w-[240px] rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700"
        >
          <option value="">All feuds (platform-wide)</option>
          {feudOptions.map((f) => (
            <option key={f.feud_id} value={f.feud_id}>
              {f.title || `Feud #${f.feud_id}`}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertTriangle size={14} />
          {error}
        </div>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile
          icon={Activity}
          label="Active feuds"
          value={summary ? formatCompact(summary.active_feuds_count) : "—"}
          caption={summary ? `${formatCompact(summary.total_feuds_count)} total` : undefined}
        />
        <StatTile
          icon={DollarSign}
          label="Gross revenue"
          value={summary ? formatCurrency(summary.total_revenue) : "—"}
          caption={
            summary
              ? Number(summary.total_entry_revenue) > 0
                ? `${formatCurrency(summary.total_entry_revenue)} entry + ${formatCurrency(summary.total_boost_revenue)} boosts`
                : "From boost purchases"
              : undefined
          }
        />
        <StatTile
          icon={Trophy}
          label="Platform earnings"
          value={summary ? formatCurrency(summary.total_platform_earnings_settled) : "—"}
          caption="Settled payouts only"
        />
        <StatTile
          icon={Eye}
          label="Visitors"
          value={summary ? formatCompact(summary.total_visitors) : "—"}
          caption="Total page views"
        />
        <StatTile
          icon={Users}
          label="Players"
          value={summary ? formatCompact(summary.total_players) : "—"}
          caption="Registered entrants"
        />
        <StatTile
          icon={Percent}
          label="Conversion"
          value={summary ? formatPercent(summary.conversion_rate_percent) : "—"}
          caption="Visitors → players"
        />
      </div>

      {/* Engagement + monetization row */}
      <div className="mt-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Engagement &amp; monetization
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatTile
            icon={Gamepad2}
            label="Attempts played"
            value={summary ? formatCompact(summary.total_attempts) : "—"}
            caption="All feuds, all time"
          />
          <StatTile
            icon={Target}
            label="Attempts / player"
            value={summary ? formatDecimal(summary.avg_attempts_per_player) : "—"}
            caption={summary ? `${formatCompact(summary.total_player_entries)} registrations` : undefined}
          />
          <StatTile
            icon={Layers}
            label="Multi-feud players"
            value={summary ? formatCompact(summary.multi_feud_players_count) : "—"}
            caption={
              summary
                ? `${formatPercent(sharePercent(summary.multi_feud_players_count, summary.unique_players_count))} of ${formatCompact(
                    summary.unique_players_count
                  )} people`
                : undefined
            }
          />
          <StatTile
            icon={ShoppingBag}
            label="Boost buyers"
            value={summary ? formatCompact(summary.boost_buyers_count) : "—"}
            caption={
              summary
                ? `${formatPercent(sharePercent(summary.boost_buyers_count, summary.unique_players_count))} of people ever bought`
                : undefined
            }
          />
          <StatTile
            icon={Receipt}
            label="Purchases"
            value={summary ? formatCompact(summary.total_boost_purchases) : "—"}
            // The pass split is shown only once the summary endpoint reports
            // it, so this reads correctly against both the current shape and
            // the one that adds feud_boost_unlimited_purchase to the
            // aggregation — rather than printing a confident "0 pass" while
            // the backend simply isn't counting them yet.
            caption={
              summary
                ? `${formatCompact(summary.total_single_boost_purchases)} single + ${formatCompact(
                    summary.total_combo_purchases
                  )} combo${
                    summary.total_unlimited_pass_purchases != null
                      ? ` + ${formatCompact(summary.total_unlimited_pass_purchases)} pass`
                      : ""
                  }`
                : undefined
            }
          />
        </div>
      </div>

      {/* Leaderboards + geography. The two leaderboards rank feuds against each
          other, so they only mean something platform-wide. */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {!isScoped && (
          <Leaderboard title="Revenue leaderboard" icon={DollarSign} rows={revenueLeaderboard} formatValue={formatCurrency} />
        )}
        {!isScoped && (
          <Leaderboard title="Most visited feuds" icon={Sparkles} rows={visitorLeaderboard} formatValue={formatCompact} />
        )}
        <div className={isScoped ? "" : "lg:col-span-2"}>
          <Leaderboard
            title={isScoped ? "Player geography (this feud)" : "Player geography"}
            icon={Globe}
            rows={geographyRows}
            formatValue={formatCompact}
            emptyLabel="No recognisable phone numbers yet."
            footer={
              <div className="mt-3 space-y-1 border-t border-gray-100 pt-2 text-[11px] text-gray-400">
                <p>
                  {geoKnown + geoUnknown === 0
                    ? "No player phone numbers recorded yet."
                    : `Dial code of ${formatCompact(geoKnown)} of ${formatCompact(
                        geoKnown + geoUnknown
                      )} players${geoUnknown > 0 ? ` · ${formatCompact(geoUnknown)} unrecognised` : ""}`}
                </p>
                {geographyRows.some((r) => r.id === "+1" || r.id === "+7") && (
                  <p>A stored number can't separate +1 (US/Canada) or +7 (Russia/Kazakhstan).</p>
                )}
              </div>
            }
          />
        </div>
      </div>

      {/* Feud browser — always platform-wide, with its own filters, so the scope
          picker above never leaves you without a way to reach another feud. */}
      <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-gray-500">All feuds</h3>

      {/* Filters */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                status === s ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              Sort: {opt.label}
            </option>
          ))}
        </select>

        <div className="relative ml-auto">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search feud titles…"
            className="w-56 rounded-lg border border-gray-200 py-1.5 pl-8 pr-3 text-xs text-gray-700 placeholder:text-gray-400 focus:border-primary-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Feuds table */}
      <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-500">
                <th className="px-4 py-2.5 font-medium">Feud</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Time left</th>
                <th className="px-4 py-2.5 font-medium">Revenue</th>
                <th className="px-4 py-2.5 font-medium">Visitors</th>
                <th className="px-4 py-2.5 font-medium">Players</th>
                <th className="px-4 py-2.5 font-medium">Conv.</th>
                <th className="px-4 py-2.5 font-medium">Seller</th>
              </tr>
            </thead>
            <tbody>
              {loading && feudsData.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                    Loading…
                  </td>
                </tr>
              ) : feudsData.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                    No feuds match these filters.
                  </td>
                </tr>
              ) : (
                feudsData.items.map((f) => (
                  <tr key={f.feud_id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                          <Gamepad2 size={13} />
                        </span>
                        <div className="min-w-0">
                          <a
                            href={f.public_url}
                            target="_blank"
                            rel="noreferrer"
                            className="block max-w-[220px] truncate font-medium text-gray-900 hover:text-primary-600"
                          >
                            {f.title || "Untitled feud"}
                          </a>
                          <div className="text-[11px] text-gray-400">{f.game_title || "—"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={f.status} />
                    </td>
                    <td className="px-4 py-3">
                      <TimeLeftCell status={f.status} startTime={f.start_time} endTime={f.end_time} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold tabular-nums text-gray-900">{formatCurrency(f.total_revenue)}</div>
                      <div className="text-[11px] text-gray-400">
                        {Number(f.revenue_amount) > 0
                          ? `${formatCurrency(f.revenue_amount)} entry${
                              Number(f.boost_revenue_amount) > 0 ? ` + ${formatCurrency(f.boost_revenue_amount)} boosts` : ""
                            }`
                          : Number(f.boost_revenue_amount) > 0
                          ? "From boosts"
                          : "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-gray-700">{formatCompact(f.impressions_count)}</td>
                    <td className="px-4 py-3 tabular-nums text-gray-700">{formatCompact(f.players_count)}</td>
                    <td className="px-4 py-3 tabular-nums text-gray-700">{formatPercent(f.conversion_rate_percent)}</td>
                    <td className="px-4 py-3 max-w-[140px] truncate text-gray-500">{f.seller_email || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5">
          <span className="text-[11px] text-gray-400">
            Page {feudsData.paging?.page || page} of {totalPages} · {feudsData.paging?.total ?? feudsData.items.length} feuds
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {summary && summary.total_feuds_count === 0 && (
        <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-200 py-10 text-center">
          <XCircle size={20} className="text-gray-300" />
          <p className="text-xs text-gray-400">No feuds have been created yet.</p>
        </div>
      )}

      {(summary?.top_feud_by_revenue || summary?.top_feud_by_visitors) && (
        <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-gray-400">
          <Clock size={12} className="mt-0.5" />
          Highlights: {summary?.top_feud_by_revenue?.title ? (
            <span>
              <span className="font-medium text-gray-600">{summary.top_feud_by_revenue.title}</span> leads on revenue (
              {formatCurrency(summary.top_feud_by_revenue.revenue)})
            </span>
          ) : null}
          {summary?.top_feud_by_visitors?.title ? (
            <span>
              · <span className="font-medium text-gray-600">{summary.top_feud_by_visitors.title}</span> leads on visitors (
              {formatCompact(summary.top_feud_by_visitors.visitors)})
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
