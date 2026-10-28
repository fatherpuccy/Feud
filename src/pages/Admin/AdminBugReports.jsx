import { useCallback, useEffect, useState } from "react";
import { adminListBugReports, adminUpdateBugReportStatus } from "../../api/adminService";

const STATUS_TABS = [
  { value: "open", label: "Open" },
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
  { value: "all", label: "All" },
];

const STATUS_LABELS = {
  new: "New",
  in_progress: "In progress",
  resolved: "Resolved",
};

const STATUS_BADGE = {
  new: "bg-orange-100 text-orange-700",
  in_progress: "bg-blue-100 text-blue-700",
  resolved: "bg-emerald-100 text-emerald-700",
};

const AUTO_REFRESH_MS = 30000;

function formatDate(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString();
  } catch (_) {
    return "";
  }
}

// Bug reports visitors sent from the "Report a bug" link in the site footer.
export default function AdminBugReports({ onCountsChange }) {
  const [status, setStatus] = useState("open");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [noteDrafts, setNoteDrafts] = useState({});

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      if (!silent) setError("");
      try {
        const data = await adminListBugReports({ status, page: 1, perPage: 50 });
        setItems(Array.isArray(data?.items) ? data.items : []);
        onCountsChange?.(Number(data?.new_count) || 0);
      } catch (err) {
        if (!silent) setError(err?.message || "Failed to load bug reports.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [status, onCountsChange]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => load({ silent: true }), AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const updateStatus = async (report, nextStatus) => {
    setBusyId(report.id);
    setError("");
    try {
      const draft = noteDrafts[report.id];
      await adminUpdateBugReportStatus({
        id: report.id,
        status: nextStatus,
        adminNote: draft !== undefined ? draft : undefined,
      });
      setNoteDrafts((prev) => {
        const next = { ...prev };
        delete next[report.id];
        return next;
      });
      await load({ silent: true });
    } catch (err) {
      setError(err?.message || "Failed to update the bug report.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Bug Reports</h2>
        <button type="button" onClick={() => load()} className="text-xs px-3 py-1 rounded border border-gray-300">
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 mb-4">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatus(tab.value)}
            className={`text-xs px-3 py-1.5 rounded border ${
              status === tab.value
                ? "border-orange-500 bg-orange-50 text-orange-700 font-medium"
                : "border-gray-300 text-gray-600"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

      {loading ? (
        <div className="text-sm text-gray-600">Loading…</div>
      ) : items.length === 0 ? (
        <div className="text-sm text-gray-600">
          {status === "open" ? "No open bug reports." : "Nothing here yet."}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((r) => {
            const busy = busyId === r.id;
            const note = noteDrafts[r.id] !== undefined ? noteDrafts[r.id] : r.admin_note || "";
            return (
              <div key={r.id} className="border border-gray-200 rounded-md p-3 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">Report #{r.id}</span>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${STATUS_BADGE[r.status] || "bg-gray-100 text-gray-700"}`}>
                      {STATUS_LABELS[r.status] || r.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400">{formatDate(r.created_at)}</div>
                </div>

                <p className="mt-2 text-sm text-gray-800 whitespace-pre-wrap break-words">{r.description}</p>

                <dl className="mt-2 grid gap-x-4 gap-y-1 text-xs text-gray-500 sm:grid-cols-[auto_1fr]">
                  {r.page_url && (
                    <>
                      <dt className="font-medium">Page</dt>
                      <dd className="break-all">
                        <a href={r.page_url} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                          {r.page_url}
                        </a>
                      </dd>
                    </>
                  )}
                  {r.contact_email && (
                    <>
                      <dt className="font-medium">Email</dt>
                      <dd className="break-all">
                        <a href={`mailto:${r.contact_email}`} className="text-blue-600 underline">
                          {r.contact_email}
                        </a>
                      </dd>
                    </>
                  )}
                  {r.viewport && (
                    <>
                      <dt className="font-medium">Window</dt>
                      <dd>{r.viewport}</dd>
                    </>
                  )}
                  {r.user_agent && (
                    <>
                      <dt className="font-medium">Browser</dt>
                      <dd className="break-words">{r.user_agent}</dd>
                    </>
                  )}
                </dl>

                <div className="mt-3 space-y-2">
                  <textarea
                    value={note}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    rows={2}
                    placeholder="Private note for the team (optional)"
                    className="w-full text-sm border border-gray-300 rounded-md p-2"
                  />
                  <div className="flex flex-wrap gap-2">
                    {["new", "in_progress", "resolved"]
                      .filter((s) => s !== r.status)
                      .map((s) => (
                        <button
                          key={s}
                          type="button"
                          disabled={busy}
                          onClick={() => updateStatus(r, s)}
                          className={`text-xs px-3 py-1 rounded disabled:opacity-50 ${
                            s === "resolved"
                              ? "bg-emerald-600 text-white"
                              : "border border-gray-300 text-gray-700"
                          }`}
                        >
                          {busy ? "Saving..." : `Mark ${STATUS_LABELS[s].toLowerCase()}`}
                        </button>
                      ))}
                    {noteDrafts[r.id] !== undefined && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateStatus(r, r.status)}
                        className="text-xs px-3 py-1 rounded border border-orange-300 text-orange-700 disabled:opacity-50"
                      >
                        Save note
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
