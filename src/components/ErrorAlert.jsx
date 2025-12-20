export function ErrorAlert({ error }) {
  if (!error) return null;
  const message = error?.message || "Something went wrong";
  return (
    <div className="rounded-md bg-red-50 border border-red-200 p-3 text-red-700">
      <div className="font-medium">Error</div>
      <div className="text-sm opacity-90">{message}</div>
    </div>
  );
}

