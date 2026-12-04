// Where the iOS/Android apps may show a "top up" button that sends the player
// to a Stripe page on the web (owner's decision, 2026-12-03: no Apple/Google
// in-app purchases). Apple and Google decide this by the country of the
// player's store account, not by where they are:
//   - United States: apps may link out to a web payment (Epic v. Apple and
//     Epic v. Google, 2025). Check the current store terms before each release;
//     Google may require enrolling in its US external-links program.
//   - Elsewhere: the app must not offer, link to or point at web payments. It
//     shows usage and free usage only; players who top up on feuds.ca on their
//     own still see the credit in the app (one balance per email).
// The website is never restricted.
import { useEffect, useState } from "react";
import { registerPlugin } from "@capacitor/core";
import { isNativeApp, nativePlatform } from "./nativeApp";

export const WEB_TOPUP_COUNTRIES = {
  ios: ["US"],
  android: ["US"],
};

const Storefront = registerPlugin("Storefront");

// App Store gives ISO alpha-3 ("USA"); Play gives alpha-2 ("US").
const ALPHA3_TO_ALPHA2 = { USA: "US", CAN: "CA", QAT: "QA", GBR: "GB", FRA: "FR", DEU: "DE", NLD: "NL" };

function normalizeCountry(code) {
  const c = String(code || "").trim().toUpperCase();
  if (c.length === 3) return ALPHA3_TO_ALPHA2[c] || "";
  return c.length === 2 ? c : "";
}

let countryPromise = null;

// The store country ("US", ...) or "" when unknown. Cached for the session.
export function getStoreCountry() {
  if (!isNativeApp()) return Promise.resolve("");
  if (!countryPromise) {
    countryPromise = Storefront.getCountryCode()
      .then((res) => normalizeCountry(res?.countryCode))
      .catch(() => "");
  }
  return countryPromise;
}

export async function canTopUpOnWeb() {
  if (!isNativeApp()) return true;
  const allowed = WEB_TOPUP_COUNTRIES[nativePlatform()] || [];
  const country = await getStoreCountry();
  return Boolean(country) && allowed.includes(country);
}

// true on the website; in the apps, true only once the store country is known
// and allowed. Unknown country = no button (the safe side of the store rules).
export function useWebTopupAllowed() {
  const [allowed, setAllowed] = useState(() => !isNativeApp());
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    let cancelled = false;
    canTopUpOnWeb().then((ok) => {
      if (!cancelled) setAllowed(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return allowed;
}
