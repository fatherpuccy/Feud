import { useEffect, useState } from "react";
import { feudGamingPlatformUserUpdateProfilePATCH, feudGamingPlatformGetLoggedInUserGET } from "../api/feudgamingplatformService";
import { authenticationAuthMeGET } from "../api/authenticationService";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { useAuth } from "../hooks/useAuth";

export default function Settings() {
  const { user, loading, refresh } = useAuth();
  const [form, setForm] = useState({
    email: "",
    username: "",
    firstName: "",
    lastName: "",
    phone: "",
    country: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    stateRegion: "",
    postalCode: "",
    aboutMe: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const CACHE_KEY = "feud_settings_form";

  // Load cached values immediately so navigation away/back keeps entries visible.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const cached = JSON.parse(raw);
      setForm((prev) => ({ ...prev, ...cached }));
    } catch {
      // ignore cache errors
    }
  }, []);

  // Persist current entries so they remain after navigation.
  useEffect(() => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(form));
    } catch {
      // ignore cache errors
    }
  }, [form]);

  useEffect(() => {
    if (!user) return;
    const pick = (...values) => values.find((v) => v !== undefined && v !== null && v !== "") ?? "";
    setForm((prev) => ({
      email: pick(user.email, prev.email),
      username: pick(user.username, prev.username),
      firstName: pick(user.first_name, user.firstName, prev.firstName),
      lastName: pick(user.last_name, user.lastName, prev.lastName),
      phone: pick(user.phone, prev.phone),
      country: pick(user.country_of_residence, user.country, prev.country),
      addressLine1: pick(user.address_line1, prev.addressLine1),
      addressLine2: pick(user.address_line2, prev.addressLine2),
      city: pick(user.city, prev.city),
      stateRegion: pick(user.state_region, prev.stateRegion),
      postalCode: pick(user.postal_code, prev.postalCode),
      aboutMe: pick(user.about_me, prev.aboutMe),
    }));
  }, [user]);

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      // Build a partial payload: only include fields that are non-empty and changed
      const existing = user || {};
      const setIfChanged = (obj, key, value, existingValue) => {
        const v = (value ?? "").trim();
        const ev = (existingValue ?? "").trim();
        if (v !== "" && v !== ev) obj[key] = v;
      };

      const payload = {};
      setIfChanged(payload, "email", form.email, existing.email);
      setIfChanged(payload, "username", form.username, existing.username);
      setIfChanged(payload, "first_name", form.firstName, existing.first_name);
      setIfChanged(payload, "last_name", form.lastName, existing.last_name);
      setIfChanged(payload, "phone", form.phone, existing.phone);
      setIfChanged(payload, "country_of_residence", form.country, existing.country_of_residence);
      setIfChanged(payload, "address_line1", form.addressLine1, existing.address_line1);
      setIfChanged(payload, "address_line2", form.addressLine2, existing.address_line2);
      setIfChanged(payload, "city", form.city, existing.city);
      setIfChanged(payload, "state_region", form.stateRegion, existing.state_region);
      setIfChanged(payload, "postal_code", form.postalCode, existing.postal_code);
      setIfChanged(payload, "about_me", form.aboutMe, existing.about_me);
      // Also include legacy `bio` field to support backends that use `bio` instead of `about_me`
      setIfChanged(payload, "bio", form.aboutMe, existing.bio || existing.about_me);

      // Keep existing profile picture untouched (the upload happens on the profile page).
      if (user?.profile_picture) payload.profile_picture = user.profile_picture;

      // If nothing changed, no need to call the API
      if (Object.keys(payload).length === 0) {
        setSaved(true);
        setSaving(false);
        return;
      }

      await feudGamingPlatformUserUpdateProfilePATCH({ data: payload });
      // Verify the backend persisted the profile by fetching the logged-in user
      const serverUser = await feudGamingPlatformGetLoggedInUserGET().catch(() => null);
      if (!serverUser) {
        throw new Error("Failed to verify updated profile from server.");
      }
      // If the server doesn't reflect our about_me or bio, surface an error so it's obvious
      const serverBio = (serverUser.about_me || serverUser.bio || "").trim();
      if (serverBio !== (form.aboutMe || "").trim()) {
        throw new Error("Server did not persist About you. Please try again.");
      }
      // Try to also fetch auth "me" data to ensure identity fields (email/username) are present
      let me = null;
      try {
        me = await authenticationAuthMeGET().catch(() => null);
      } catch (_) {
        me = null;
      }

      // Refresh auth user context
      await refresh();
      // Clear cached form to avoid stale localStorage overwriting saved values
      try {
        localStorage.removeItem(CACHE_KEY);
      } catch {}

      // Merge serverUser with auth "me" (prefer `me` for identity fields)
      const authoritative = me ? { ...serverUser, ...me } : serverUser;
      console.debug("Settings: authoritative user after save:", authoritative);

      // Update form state to authoritative server values so fields don't disappear
      setForm({
        email: authoritative.email || "",
        username: authoritative.username || "",
        firstName: authoritative.first_name || "",
        lastName: authoritative.last_name || "",
        phone: authoritative.phone || "",
        country: authoritative.country_of_residence || "",
        addressLine1: authoritative.address_line1 || "",
        addressLine2: authoritative.address_line2 || "",
        city: authoritative.city || "",
        stateRegion: authoritative.state_region || "",
        postalCode: authoritative.postal_code || "",
        aboutMe: (authoritative.about_me || authoritative.bio || "")
      });
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !user) return <Loading />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-10">
        <div className="mb-8">
          <h1 className="mt-2 text-3xl font-bold text-gray-900">Settings</h1>
          <p className="mt-2 text-sm text-gray-600">
            Update the information you provided when signing up. These details are used for your profile and payouts.
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <ErrorAlert error={error} />
          </div>
        )}
        {saved && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Profile updated successfully.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={handleChange("email")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={form.username}
                onChange={handleChange("username")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="firstName">First name</label>
              <input
                id="firstName"
                type="text"
                value={form.firstName}
                onChange={handleChange("firstName")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="lastName">Last name</label>
              <input
                id="lastName"
                type="text"
                value={form.lastName}
                onChange={handleChange("lastName")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="phone">Phone</label>
              <input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange("phone")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="country">Country of residence</label>
              <input
                id="country"
                type="text"
                value={form.country}
                onChange={handleChange("country")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-800" htmlFor="addressLine1">Address line 1</label>
            <input
              id="addressLine1"
              type="text"
              value={form.addressLine1}
              onChange={handleChange("addressLine1")}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-800" htmlFor="addressLine2">Address line 2 (optional)</label>
            <input
              id="addressLine2"
              type="text"
              value={form.addressLine2}
              onChange={handleChange("addressLine2")}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="city">City</label>
              <input
                id="city"
                type="text"
                value={form.city}
                onChange={handleChange("city")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="stateRegion">State / region</label>
              <input
                id="stateRegion"
                type="text"
                value={form.stateRegion}
                onChange={handleChange("stateRegion")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-800" htmlFor="postalCode">Postal code</label>
              <input
                id="postalCode"
                type="text"
                required
                value={form.postalCode}
                onChange={handleChange("postalCode")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-800" htmlFor="aboutMe">About you (Shown on your Feud page)</label>
            <textarea
              id="aboutMe"
              value={form.aboutMe}
              onChange={handleChange("aboutMe")}
              rows={4}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
