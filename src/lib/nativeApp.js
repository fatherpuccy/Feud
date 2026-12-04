// Everything that differs between the website and the iOS/Android apps lives
// here. The apps are the same React build wrapped by Capacitor; on the website
// every helper below falls back to normal browser behaviour.
import { Capacitor } from "@capacitor/core";

export const PUBLIC_SITE_URL = "https://feuds.ca";

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch (_) {
    return false;
  }
}

// "ios" | "android" | "web"
export function nativePlatform() {
  try {
    return Capacitor.getPlatform();
  } catch (_) {
    return "web";
  }
}

// The origin to put in links people share or that Stripe sends people back
// to. Inside the app window.location.origin is a local address
// (https://localhost / capacitor://localhost) that means nothing to anyone else.
export function publicOrigin() {
  if (isNativeApp()) return PUBLIC_SITE_URL;
  return typeof window !== "undefined" && window.location?.origin ? window.location.origin : PUBLIC_SITE_URL;
}

// Opens a page outside Feud: an in-app browser sheet in the apps, a new tab on
// the website.
export async function openExternal(url) {
  if (!url) return;
  if (isNativeApp()) {
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

// Turns a URL into an in-app route when it points at Feud itself (a relative
// path, the app's own origin, or feuds.ca). Returns null for other sites.
export function toInAppPath(rawUrl) {
  if (!rawUrl || typeof window === "undefined") return null;
  let url;
  try {
    url = new URL(String(rawUrl), window.location.href);
  } catch (_) {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  const own = url.origin === window.location.origin || host === "feuds.ca";
  if (!own) return null;
  return `${url.pathname}${url.search}${url.hash}` || "/";
}

let shimsInstalled = false;

// The app has no tabs: window.open and target="_blank" links would either do
// nothing or leave the app. Route Feud pages inside the app and send other
// sites to the in-app browser. Website behaviour is untouched.
export function installNativeLinkShims(navigate) {
  if (!isNativeApp() || shimsInstalled) return;
  shimsInstalled = true;

  const originalOpen = window.open.bind(window);
  window.open = (url, target, features) => {
    const path = toInAppPath(url);
    if (path) {
      navigate(path);
      return null;
    }
    if (url && /^https?:/i.test(String(url))) {
      openExternal(String(url));
      return null;
    }
    return originalOpen(url, target, features);
  };

  document.addEventListener(
    "click",
    (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const anchor = event.target?.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (/^(mailto:|tel:|sms:)/i.test(href)) return;
      const path = toInAppPath(anchor.href);
      if (path) {
        // Same-page links work as-is; only new-tab ones need help.
        if (anchor.target === "_blank") {
          event.preventDefault();
          navigate(path);
        }
        return;
      }
      if (/^https?:/i.test(anchor.href)) {
        event.preventDefault();
        openExternal(anchor.href);
      }
    },
    true
  );
}

// Status bar, Android back button and links that open the app
// (https://feuds.ca/... once app links are set up). Returns a cleanup function.
export async function initNativeApp(navigate) {
  if (!isNativeApp()) return () => {};
  document.documentElement.classList.add("native-app", `native-${nativePlatform()}`);
  installNativeLinkShims(navigate);

  const [{ App }, { StatusBar, Style }] = await Promise.all([
    import("@capacitor/app"),
    import("@capacitor/status-bar"),
  ]);

  try {
    await StatusBar.setStyle({ style: Style.Light });
  } catch (_) {
    // Not every platform supports every status bar call.
  }

  const handles = [];
  handles.push(
    await App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack && window.history.length > 1) {
        window.history.back();
      } else {
        App.exitApp();
      }
    })
  );
  handles.push(
    await App.addListener("appUrlOpen", async ({ url }) => {
      const path = toInAppPath(url);
      if (!path) return;
      try {
        const { Browser } = await import("@capacitor/browser");
        await Browser.close();
      } catch (_) {
        // No browser sheet open.
      }
      navigate(path);
    })
  );

  return () => handles.forEach((h) => h?.remove?.());
}

// Runs fn whenever the app comes back to the foreground or an in-app browser
// sheet closes (e.g. after Stripe onboarding). No-op on the website.
export function onAppReturn(fn) {
  if (!isNativeApp()) return () => {};
  const handles = [];
  let stopped = false;
  (async () => {
    const [{ App }, { Browser }] = await Promise.all([import("@capacitor/app"), import("@capacitor/browser")]);
    const a = await App.addListener("resume", fn);
    const b = await Browser.addListener("browserFinished", fn);
    if (stopped) {
      a.remove();
      b.remove();
    } else {
      handles.push(a, b);
    }
  })();
  return () => {
    stopped = true;
    handles.forEach((h) => h?.remove?.());
  };
}
