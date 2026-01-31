import { useEffect, useState } from "react";
import { feudGamingPlatformGetLoggedInUserGET } from "../api/feudgamingplatformService";
import { authenticationUserUpdateProfilePATCH } from "../api/authenticationService";
import { authenticationAuthMeGET } from "../api/authenticationService";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { useAuth } from "../hooks/useAuth";

export default function Settings() {
  const { user, loading, refresh, setUser } = useAuth();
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

  // Helper: merge server `user` values into the form safely (skip null/undefined/empty)
  const mergeUserIntoForm = (prev, userObj) => {
    if (!userObj) return prev;
    const pick = (...values) => values.find((v) => v !== undefined && v !== null && v !== "") ?? "";
    return {
      email: prev.email && prev.email !== "" ? prev.email : pick(userObj.email, prev.email),
      username: prev.username && prev.username !== "" ? prev.username : pick(userObj.username, prev.username),
      firstName: prev.firstName && prev.firstName !== "" ? prev.firstName : pick(userObj.first_name, userObj.firstName, prev.firstName),
      lastName: prev.lastName && prev.lastName !== "" ? prev.lastName : pick(userObj.last_name, userObj.lastName, prev.lastName),
      phone: prev.phone && prev.phone !== "" ? prev.phone : pick(userObj.phone, prev.phone),
      country: prev.country && prev.country !== "" ? prev.country : pick(userObj.country_of_residence, userObj.country, prev.country),
      addressLine1: prev.addressLine1 && prev.addressLine1 !== "" ? prev.addressLine1 : pick(userObj.address_line1, prev.addressLine1),
      addressLine2: prev.addressLine2 && prev.addressLine2 !== "" ? prev.addressLine2 : pick(userObj.address_line2, prev.addressLine2),
      city: prev.city && prev.city !== "" ? prev.city : pick(userObj.city, prev.city),
      stateRegion: prev.stateRegion && prev.stateRegion !== "" ? prev.stateRegion : pick(userObj.state_region, prev.stateRegion),
      postalCode: prev.postalCode && prev.postalCode !== "" ? prev.postalCode : pick(userObj.postal_code, prev.postalCode),
      aboutMe: prev.aboutMe && prev.aboutMe !== "" ? prev.aboutMe : pick(userObj.about_me, userObj.bio, prev.aboutMe),
    };
  };
  // Load cached values immediately so navigation away/back keeps entries visible.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const cached = JSON.parse(raw);
      const filtered = Object.keys(cached || {}).reduce((acc, k) => {
        const v = cached[k];
        if (v !== undefined && v !== null && v !== "") acc[k] = v;
        return acc;
      }, {});
      if (Object.keys(filtered).length > 0) setForm((prev) => ({ ...prev, ...filtered }));
    } catch {
      // ignore cache errors
    }
  }, []);

  // If there's no cache, but we already have `user` on mount, populate from user.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw && user) {
        setForm((prev) => mergeUserIntoForm(prev, user));
      }
    } catch {
      // ignore
    }
  }, [user]);

  // Persist current entries so they remain after navigation.
  useEffect(() => {
    try {
      const toStore = Object.keys(form).reduce((acc, k) => {
        const v = form[k];
        if (v !== undefined && v !== null && v !== "") acc[k] = v;
        return acc;
      }, {});
      localStorage.setItem(CACHE_KEY, JSON.stringify(toStore));
    } catch {
      // ignore cache errors
    }
  }, [form]);

  useEffect(() => {
    if (!user) return;
    const pick = (...values) => values.find((v) => v !== undefined && v !== null && v !== "") ?? "";
    setForm((prev) => ({
      email: prev.email && prev.email !== "" ? prev.email : pick(user.email, prev.email),
      username: prev.username && prev.username !== "" ? prev.username : pick(user.username, prev.username),
      firstName: prev.firstName && prev.firstName !== "" ? prev.firstName : pick(user.first_name, user.firstName, prev.firstName),
      lastName: prev.lastName && prev.lastName !== "" ? prev.lastName : pick(user.last_name, user.lastName, prev.lastName),
      phone: prev.phone && prev.phone !== "" ? prev.phone : pick(user.phone, prev.phone),
      country: prev.country && prev.country !== "" ? prev.country : pick(user.country_of_residence, user.country, prev.country),
      addressLine1: prev.addressLine1 && prev.addressLine1 !== "" ? prev.addressLine1 : pick(user.address_line1, prev.addressLine1),
      addressLine2: prev.addressLine2 && prev.addressLine2 !== "" ? prev.addressLine2 : pick(user.address_line2, prev.addressLine2),
      city: prev.city && prev.city !== "" ? prev.city : pick(user.city, prev.city),
      stateRegion: prev.stateRegion && prev.stateRegion !== "" ? prev.stateRegion : pick(user.state_region, prev.stateRegion),
      postalCode: prev.postalCode && prev.postalCode !== "" ? prev.postalCode : pick(user.postal_code, prev.postalCode),
      aboutMe: prev.aboutMe && prev.aboutMe !== "" ? prev.aboutMe : pick(user.about_me, user.bio, prev.aboutMe),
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
      // Build a diff payload (PATCH): include only fields that changed
      const existing = user || {};

      // Helper: create a consistent string for comparison
      const norm = (v) => (v === undefined || v === null ? "" : String(v).trim());

      // Map form fields to backend keys
      const fieldMap = {
        email: "email",
        username: "username",
        firstName: "first_name",
        lastName: "last_name",
        phone: "phone",
        country: "country_of_residence",
        addressLine1: "address_line1",
        addressLine2: "address_line2",
        city: "city",
        stateRegion: "state_region",
        postalCode: "postal_code",
        aboutMe: "about_me",
      };

      const payload = {};
      Object.entries(fieldMap).forEach(([formKey, apiKey]) => {
        const f = norm(form[formKey]);
        const e = norm(existing[apiKey] ?? existing[formKey]);
        if (f !== e) {
          // If user cleared the field (empty string) intentionally, send empty string
          // Otherwise send the new value
          payload[apiKey] = f === "" ? "" : form[formKey];
        }
      });

      // backward-compat: if backend expects `bio` instead of `about_me`, include it when changed
      if (Object.prototype.hasOwnProperty.call(payload, "about_me")) {
        payload.bio = payload.about_me;
      }

      // Do NOT include profile_picture unless it actually changed (upload flow manages it separately).
      // If backend still requires it, we'll preserve existing value by not sending it here and
      // refreshing the auth/user state after save.

      // Utility: strip undefined keys (safety)
      const stripUndefined = (obj) => {
        const r = {};
        Object.keys(obj).forEach((k) => {
          const v = obj[k];
          if (v !== undefined) r[k] = v;
        });
        return r;
      };

      const finalPayload = stripUndefined(payload);

      // If nothing changed, no need to call the API
      if (Object.keys(finalPayload).length === 0) {
        setSaved(true);
        setSaving(false);
        return;
      }

      if (process.env.NODE_ENV === "development") console.debug("Settings: sending payload:", finalPayload);

      const res = await authenticationUserUpdateProfilePATCH({ data: finalPayload });
      if (process.env.NODE_ENV === "development") console.debug("Settings: update response:", res);
      // Verify the backend persisted the profile by fetching the logged-in user
      const serverUser = await feudGamingPlatformGetLoggedInUserGET().catch(() => null);
      if (!serverUser) {
        throw new Error("Failed to verify updated profile from server.");
      }
      // If the server doesn't reflect our about_me or bio, surface a non-fatal warning
      // but do not abort the save flow — continue to refresh auth state so other
      // fields are persisted even if the `about_me` field is delayed or returned
      // under a different key by the backend.
      const serverBio = (serverUser.about_me || serverUser.bio || "").trim();
      if (serverBio !== (form.aboutMe || "").trim()) {
        if (process.env.NODE_ENV === "development") console.warn("About me not immediately persisted by server.");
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

      // Merge serverUser with auth "me" (prefer `me` for identity fields)
      const authoritative = me ? { ...serverUser, ...me } : serverUser;
      if (process.env.NODE_ENV === "development") console.debug("Settings: authoritative user after save:", authoritative);
      // Update auth context so app shows latest user immediately
      try {
        setUser(authoritative);
      } catch (_e) {}

      // Update form state with authoritative server values, but only overwrite
      // fields that the server actually returned. This prevents partial server
      // responses from clearing local fields (the root cause of the bug).
      const apiToForm = {
        email: "email",
        username: "username",
        first_name: "firstName",
        last_name: "lastName",
        phone: "phone",
        country_of_residence: "country",
        address_line1: "addressLine1",
        address_line2: "addressLine2",
        city: "city",
        state_region: "stateRegion",
        postal_code: "postalCode",
        about_me: "aboutMe",
        bio: "aboutMe",
      };

      // Build the next form state deterministically (use current `form` as baseline)
      const next = { ...form };
      Object.keys(apiToForm).forEach((apiKey) => {
        const formKey = apiToForm[apiKey];
        const val = authoritative[apiKey];
        const sentThisField = Object.prototype.hasOwnProperty.call(finalPayload, apiKey);
        if (sentThisField) {
          if (val === undefined || val === null) {
            // Server did not return the sent field; keep local value to avoid clearing
            return;
          }
          next[formKey] = val === "" ? "" : String(val);
          return;
        }
        if (val !== undefined && val !== null && String(val).trim() !== "") {
          next[formKey] = String(val);
        }
      });

      // Apply next form state and persist only non-empty values to cache
      setForm(next);
      try {
        const toStore = Object.keys(next).reduce((acc, k) => {
          const v = next[k];
          if (v !== undefined && v !== null && v !== "") acc[k] = v;
          return acc;
        }, {});
        localStorage.setItem(CACHE_KEY, JSON.stringify(toStore));
      } catch {}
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
