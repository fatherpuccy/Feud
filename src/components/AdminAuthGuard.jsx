import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";

const adminBaseUrl =
  process.env.REACT_APP_XANO_ADMIN_MODERATION_BASE_URL ||
  process.env.REACT_APP_XANO_ADMIN_BASE_URL ||
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  "";

function normalizeBase(url) {
  if (!url) return "";
  return String(url).replace(/\/$/, "");
}

function getAdminToken() {
  try {
    return localStorage.getItem("adminAuthToken");
  } catch (_) {
    return null;
  }
}

export default function AdminAuthGuard({ children }) {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      const token = getAdminToken();
      if (!token) {
        if (mounted) {
          setIsValid(false);
          setChecking(false);
        }
        return;
      }

      // Lightweight validation: call an admin endpoint to verify token.
      // Must live in the same API group as adminBaseUrl (Admin Moderation) —
      // hitting a route from a different group returns a route-not-found
      // error rather than a real 401/403, which this only checks for.
      try {
        const base = normalizeBase(adminBaseUrl);
        const res = await fetch(`${base}/admin/feuds/pending?page=1&per_page=1`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        if (mounted) {
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("adminAuthToken");
            setIsValid(false);
          } else {
            setIsValid(true);
          }
          setChecking(false);
        }
      } catch (_) {
        if (mounted) {
          setIsValid(false);
          setChecking(false);
        }
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, []);

  if (checking) return null;
  if (!isValid) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  return children;
}
