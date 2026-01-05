import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { useAuth } from "../hooks/useAuth";
import SellerDashboard from "./SellerDashboard";
import { feudGetList } from "../api/feudMarketplaceService";
import { cn } from "../lib/utils";
import { feudGamingPlatformUserUpdateProfilePATCH } from "../api/feudgamingplatformService";

export default function Profile() {
  const navigate = useNavigate();
  const { user, loading, refresh, logout } = useAuth();
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    phone: "",
    country_of_residence: "",
    address_line1: "",
    address_line2: "",
    city: "",
    state_region: "",
    postal_code: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");
  const [upcomingFeuds, setUpcomingFeuds] = useState([]);
  const [loadingFeuds, setLoadingFeuds] = useState(false);
  const [feudsError, setFeudsError] = useState(null);

  useEffect(() => {
    if (!user && !loading) refresh();
  }, [user, loading, refresh]);

  useEffect(() => {
    if (!user) return;
    setForm({
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      username: user.username || "",
      email: user.email || "",
      phone: user.phone || "",
      country_of_residence: user.country_of_residence || "",
      address_line1: user.address_line1 || "",
      address_line2: user.address_line2 || "",
      city: user.city || "",
      state_region: user.state_region || "",
      postal_code: user.postal_code || "",
    });
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function loadFeuds() {
      setLoadingFeuds(true);
      setFeudsError(null);
      try {
        const res = await feudGetList({ seller_user_id: user.id, status: "scheduled", page: 1, per_page: 50 });
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setUpcomingFeuds(list);
      } catch (err) {
        if (!cancelled) setFeudsError(err);
      } finally {
        if (!cancelled) setLoadingFeuds(false);
      }
    }
    loadFeuds();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const referralCode = useMemo(() => user?.referral_code || user?.referral || user?.username || "", [user]);
  const referralLink = useMemo(() => {
    if (!referralCode) return "";
    try {
      return `${window.location.origin}/signup?ref=${encodeURIComponent(referralCode)}`;
    } catch (_) {
      return "";
    }
  }, [referralCode]);

  const handleChange = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    setSuccess("");
    try {
      await feudGamingPlatformUserUpdateProfilePATCH({ data: { ...form } });
      await refresh();
      setSuccess("Profile updated.");
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const normalizeItemSpecifics = (itemSpecifics) => {
    if (!itemSpecifics) return [];
    if (Array.isArray(itemSpecifics)) return itemSpecifics;
    try {
      const parsed = JSON.parse(itemSpecifics);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  };

  if (loading) return <Loading />;
  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <ErrorAlert error={{ message: "Please log in to manage your profile." }} />
        <div className="mt-4">
          <Link to="/login" className="text-orange-600 hover:underline">Go to login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Profile</div>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">Account details</h1>
          <p className="mt-2 text-sm text-gray-600">
            Keep your contact info and shipping address up to date for feuds and seller payouts.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-white"
        >
          Log out
        </button>
      </div>

      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {success && (
        <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      <form onSubmit={handleSave} className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">First name</label>
              <input
                value={form.first_name}
                onChange={handleChange("first_name")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Last name</label>
              <input
                value={form.last_name}
                onChange={handleChange("last_name")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Username</label>
              <input
                value={form.username}
                onChange={handleChange("username")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Email</label>
              <input
                value={form.email}
                readOnly
                className="mt-1 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Phone</label>
              <input
                value={form.phone}
                onChange={handleChange("phone")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Country</label>
              <input
                value={form.country_of_residence}
                onChange={handleChange("country_of_residence")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Address line 1</label>
            <input
              value={form.address_line1}
              onChange={handleChange("address_line1")}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Address line 2</label>
            <input
              value={form.address_line2}
              onChange={handleChange("address_line2")}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">City</label>
              <input
                value={form.city}
                onChange={handleChange("city")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">State / region</label>
              <input
                value={form.state_region}
                onChange={handleChange("state_region")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Postal code</label>
              <input
                value={form.postal_code}
                onChange={handleChange("postal_code")}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="text-xs uppercase tracking-[0.3em] text-gray-500">Referral</div>
            <div className="mt-3 text-sm text-gray-600">Invite new players to earn retries.</div>
            <div className="mt-4 text-sm font-semibold text-gray-900">Referral code</div>
            <div className="mt-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
              {referralCode || "Not available"}
            </div>
            {referralLink && (
              <>
                <div className="mt-4 text-sm font-semibold text-gray-900">Referral link</div>
                <div className="mt-2 break-all rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700">
                  {referralLink}
                </div>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="text-xs uppercase tracking-[0.3em] text-gray-500">Retries</div>
            <div className="mt-3 text-sm text-gray-600">
              Retries unlock after your referrals purchase their first game pass.
            </div>
            <div className="mt-4 text-2xl font-semibold text-gray-900">
              {user?.retries_available ?? 0}
            </div>
          </div>
        </div>
      </form>

      <div className="mt-12">
        <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Seller</div>
        <h2 className="mt-2 text-2xl font-semibold text-gray-900">Seller dashboard</h2>
        <p className="mt-2 text-sm text-gray-600">
          Manage your feuds and payout readiness in one place.
        </p>
        <div className="mt-6">
          <SellerDashboard embedded />
        </div>
      </div>

      <div className="mt-12">
        <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Feuds</div>
        <h2 className="mt-2 text-2xl font-semibold text-gray-900">Upcoming Feuds</h2>
        <p className="mt-2 text-sm text-gray-600">
          Your scheduled feuds will appear here once you publish them.
        </p>

        {feudsError && (
          <div className="mt-4">
            <ErrorAlert error={feudsError} />
          </div>
        )}

        <div className="mt-4 space-y-3">
          {loadingFeuds && <Loading />}
          {!loadingFeuds && upcomingFeuds.length === 0 && (
            <div className="rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-600">
              No upcoming feuds yet.
            </div>
          )}
          {upcomingFeuds.map((feud) => {
            const start = feud.start_time ? new Date(feud.start_time) : null;
            const startLabel = start ? start.toLocaleString() : "TBD";
            const specifics = normalizeItemSpecifics(feud.item_specifics);
            return (
              <div key={feud.id} className="rounded-lg border border-gray-200 px-4 py-3">
                <div className="text-sm font-semibold text-gray-900">{feud.title}</div>
                <div className="mt-1 text-xs text-gray-600">{feud.description}</div>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-600">
                  <span>
                    <span className="font-semibold text-gray-700">Start:</span> {startLabel}
                  </span>
                  <span>
                    <span className="font-semibold text-gray-700">Entry fee:</span>{" "}
                    ${feud.entry_fee_usd ?? "0"}
                  </span>
                </div>
                {specifics.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-700">
                    {specifics.map((item, index) => (
                      <span
                        key={`${item.label || "item"}-${index}`}
                        className={cn("rounded-full border border-gray-200 px-2 py-1 text-gray-600")}
                      >
                        <span className="font-semibold text-gray-700">{item.label}:</span>{" "}
                        {item.value}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
