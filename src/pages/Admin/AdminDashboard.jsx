export default function AdminDashboard() {
  return (
    <div className="min-h-screen bg-white">
      <div className="h-14 border-b border-gray-200 flex items-center px-4">
        <h1 className="text-base font-semibold text-gray-900">FEUD Admin Panel</h1>
      </div>

      <div className="flex">
        <aside className="w-56 border-r border-gray-200 min-h-[calc(100vh-56px)] p-4">
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-900">Feuds Review</div>
            <div className="text-sm text-gray-700">Disputes</div>
          </div>
        </aside>

        <main className="flex-1 p-6">
          <div className="text-sm text-gray-700">Select a section.</div>
        </main>
      </div>
    </div>
  );
}
