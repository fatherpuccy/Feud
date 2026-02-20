import { useState } from "react";
import AdminFeudsReview from "./AdminFeudsReview";
import AdminDisputes from "./AdminDisputes";
import AdminResolveToPlatform from "./AdminResolveToPlatform";

export default function AdminDashboard() {
  const [active, setActive] = useState("feuds");

  return (
    <div className="min-h-screen bg-white">
      <div className="h-14 border-b border-gray-200 flex items-center px-4">
        <h1 className="text-base font-semibold text-gray-900">FEUD Admin Panel</h1>
      </div>

      <div className="flex">
        <aside className="w-56 border-r border-gray-200 min-h-[calc(100vh-56px)] p-4">
          <div className="space-y-2">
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
              onClick={() => setActive("disputes")}
              className={`text-sm w-full text-left ${
                active === "disputes" ? "font-semibold text-gray-900" : "text-gray-700"
              }`}
            >
              Disputes
            </button>
            <button
              type="button"
              onClick={() => setActive("resolve_platform")}
              className={`text-sm w-full text-left ${
                active === "resolve_platform" ? "font-semibold text-gray-900" : "text-gray-700"
              }`}
            >
              Resolve to platform
            </button>
          </div>
        </aside>

        <main className="flex-1 p-6">
          {active === "feuds" && <AdminFeudsReview />}
          {active === "disputes" && <AdminDisputes />}
          {active === "resolve_platform" && <AdminResolveToPlatform />}
        </main>
      </div>
    </div>
  );
}
