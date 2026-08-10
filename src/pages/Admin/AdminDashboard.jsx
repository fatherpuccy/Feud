import { useState } from "react";
import AdminDashboardOverview from "./AdminDashboardOverview";
import AdminFeudsReview from "./AdminFeudsReview";

export default function AdminDashboard() {
  const [active, setActive] = useState("overview");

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
          </div>
        </aside>

        <main className="flex-1 p-6">
          {active === "overview" && <AdminDashboardOverview />}
          {active === "feuds" && <AdminFeudsReview />}
        </main>
      </div>
    </div>
  );
}
