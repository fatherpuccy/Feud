import { useEffect, useState } from "react";
import { feudGamingPlatformUserUpdateProfilePATCH } from "../api/feudgamingplatformService";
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
      const payload = {
        email: form.email.trim(),
        username: form.username.trim(),
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        phone: form.phone.trim(),
        country_of_residence: form.country.trim(),
        address_line1: form.addressLine1.trim(),
        address_line2: form.addressLine2.trim(),
        city: form.city.trim(),
        state_region: form.stateRegion.trim(),
        postal_code: form.postalCode.trim(),
        about_me: form.aboutMe.trim(),
      };

      // Keep existing profile picture untouched (the upload happens on the profile page).
      if (user?.profile_picture) {
        payload.profile_picture = user.profile_picture;
      }

      await feudGamingPlatformUserUpdateProfilePATCH({ data: payload });
      await refresh();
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
