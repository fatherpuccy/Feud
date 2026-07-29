import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import './index.css';
import './responsive.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Ad-worker purge. This site uses NO service worker and no ad network.
// Earlier releases briefly shipped ad scripts that could register a worker
// (and a web-push subscription) of their own, and a service worker survives
// in a visitor's browser until it is explicitly unregistered — deleting the
// script does not remove it. public/sw.js is a self-destroying kill switch,
// but it only replaces a worker registered at exactly /sw.js; a worker
// registered at any other path or scope would be untouched by it. So on every
// load, drop every registration and push subscription unconditionally.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) =>
      Promise.all(
        registrations.map(async (registration) => {
          try {
            const subscription = await registration.pushManager?.getSubscription();
            if (subscription) await subscription.unsubscribe();
          } catch (_) {
            // Ignore — unregistering below is what actually stops the worker.
          }
          return registration.unregister();
        })
      )
    )
    .catch(() => {
      // Ignore — nothing more we can do if the browser refuses.
    });
}

// Keep pages in light mode by default.
try {
  document.documentElement.classList.remove('dark-mode');
  localStorage.setItem('theme', 'light');
} catch (_) {
  document.documentElement.classList.remove('dark-mode');
}

const container = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
    <Analytics />
    <SpeedInsights />
  </React.StrictMode>
);

// Informational routes and the homepage are pre-rendered to static HTML at
// build time (see scripts/prerender.js) so crawlers receive real, unique
// content per page. Each snapshot is stamped with the route it was rendered
// for (data-prerender-path on #root). Only hydrate when that stamp matches the
// URL being viewed: the homepage snapshot doubles as the SPA fallback for
// non-pre-rendered routes (/marketplace, /feud/*, …), and hydrating homepage
// markup on a different route would be a guaranteed hydration mismatch — so
// there we discard the snapshot and client-render from scratch.
const normalizePath = (p) => {
  const clean = (p || "/").replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
};
const prerenderPath = container.getAttribute("data-prerender-path");
const snapshotMatchesUrl =
  prerenderPath && normalizePath(prerenderPath) === normalizePath(window.location.pathname);

if (container.hasChildNodes() && snapshotMatchesUrl) {
  ReactDOM.hydrateRoot(container, app);
} else {
  if (container.hasChildNodes()) container.replaceChildren();
  ReactDOM.createRoot(container).render(app);
}

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
