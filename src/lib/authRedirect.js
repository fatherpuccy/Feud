// Where to send someone after they log in or sign up, taken from ?redirect=.
// Only same-site paths are allowed so the param can't bounce people off-site.
export function getAuthRedirect(search, fallback = "/profile") {
  const target = new URLSearchParams(search).get("redirect") || "";
  if (!target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return fallback;
  return target;
}

// Keeps the ?redirect= param when switching between the login and signup pages.
export function withAuthRedirect(path, search) {
  const target = new URLSearchParams(search).get("redirect");
  return target ? `${path}?redirect=${encodeURIComponent(target)}` : path;
}
