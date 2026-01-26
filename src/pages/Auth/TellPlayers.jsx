import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { feudGamingPlatformUserUpdateProfilePATCH } from "../../api/feudgamingplatformService";
import { useAuth } from "../../hooks/useAuth";

export default function TellPlayers() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [about, setAbout] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await feudGamingPlatformUserUpdateProfilePATCH({ data: { about_me: about.trim() } });
      await refresh();
      navigate("/profile");
    } catch (err) {
      setError(err?.message || "Failed to save your bio.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-2">Tell your players about you</h1>
        <p className="text-sm text-gray-600 mb-4">Share a short bio or introduction that will appear on your profile.</p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">About you</label>
            <textarea
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              rows={6}
              placeholder="Tell your players who you are, what you stream, or anything you'd like them to know."
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save and continue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
