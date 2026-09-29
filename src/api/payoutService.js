import { paymentsApi } from "./apiClient";
import { handleApiError } from "./errors";

// Passed explicitly like the other services: apiClient's own env() lookup
// resolves to undefined in the browser build, which would send requests to "/".
const PAYMENTS_BASE_URL =
  process.env.REACT_APP_XANO_PAYMENTS_BASE_URL || "https://xjis-hj9i-gafl.n7e.xano.io/api:EJJ0vu-B";

// Host payout account (Stripe Connect Express) status:
// { connected, ready, details_submitted, payouts_enabled, provider_payout_status, ... }
export async function payoutGetStatus() {
  try {
    const res = await paymentsApi.request({ baseURL: PAYMENTS_BASE_URL, url: "/stripe_connect_status", method: "GET" });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Creates the host's Stripe account if needed and returns { url } for Stripe's
// hosted onboarding. Stripe sends the host back to returnUrl when done, or to
// refreshUrl if the link expired.
export async function payoutStartOnboarding({ returnUrl, refreshUrl }) {
  try {
    const res = await paymentsApi.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/stripe_connect_onboarding",
      method: "POST",
      data: { return_url: returnUrl, refresh_url: refreshUrl },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}
