import { useCallback, useEffect, useState } from "react";
import AdminDashboardOverview from "./AdminDashboardOverview";
import AdminFeudsReview from "./AdminFeudsReview";
import AdminCommentNotifications from "./AdminCommentNotifications";
import AdminBugReports from "./AdminBugReports";
import { adminListBugReports, adminListCommentNotifications, hasAdminSession } from "../../api/adminService";

const UNANSWERED_POLL_MS = 30000;

export default function AdminDashboard() {
  const [active, setActive] = useState("overview");
  const [unansweredCount, setUnansweredCount] = useState(0);
  const [newBugCount, setNewBugCount] = useState(0);

  const pollUnanswered = useCallback(async () => {
    if (!hasAdminSession()) return;
    try {
      const data = await adminListCommentNotifications({ status: "unanswered", page: 1, perPage: 1 });
      setUnansweredCount(Number(data?.unanswered_count) || 0);
    } catch (_) {
      // A failed poll just leaves the badge at its last known value.
    }
    try {
      const bugs = await adminListBugReports({ status: "new", page: 1, perPage: 1 });
      setNewBugCount(Number(bugs?.new_count) || 0);
    } catch (_) {
      // Same: keep the last known count.
    }
  }, []);

  useEffect(() => {
    pollUnanswered();
    const id = setInterval(pollUnanswered, UNANSWERED_POLL_MS);
    return () => clearInterval(id);
  }, [pollUnanswered]);

  return (
    <div className="min-h-screen bg-gray-50/60">
      <div className="h-24 border-b border-gray-200 bg-white flex items-center gap-3 px-4">
        <img
          src={`${process.env.PUBLIC_URL || ""}/feud-logo.png`}
          alt="FEUD"
          className="h-14 w-auto"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = `${process.env.PUBLIC_URL || ""}/logo192.png`;
          }}
        />
        <h1 className="text-base font-semibold text-gray-900">Admin Panel</h1>
      </div>

      <div className="flex">
        <aside className="w-56 border-r border-gray-200 bg-white min-h-[calc(100vh-96px)] p-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setActive("overview")}
              className={`text-sm w-full text-left ${
                active === "overview" ? "font-semibold text-gray-900" : "text-gray-700"
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActive("feuds")}
              className={`text-sm w-full text-left ${
                active === "feuds" ? "font-semibold text-gray-900" : "text-gray-700"
              }`}
            >
              Feuds Review
            </button>
            <button
              type="button"
              onClick={() => {
                setActive("comments");
                pollUnanswered();
              }}
              className={`flex items-center justify-between text-sm w-full text-left ${
                active === "comments" ? "font-semibold text-gray-900" : "text-gray-700"
              }`}
            >
              <span>@Feud Questions</span>
              {unansweredCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[11px] font-semibold">
                  {unansweredCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActive("bugs")}
              className={`flex items-center justify-between text-sm w-full text-left ${
                active === "bugs" ? "font-semibold text-gray-900" : "text-gray-700"
              }`}
            >
              <span>Bug Reports</span>
              {newBugCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[11px] font-semibold">
                  {newBugCount}
                </span>
              )}
            </button>
          </div>
        </aside>

        <main className="flex-1 p-6">
          {active === "overview" && <AdminDashboardOverview />}
          {active === "feuds" && <AdminFeudsReview />}
          {active === "comments" && <AdminCommentNotifications />}
          {active === "bugs" && <AdminBugReports onCountsChange={setNewBugCount} />}
        </main>
      </div>
    </div>
  );
}
