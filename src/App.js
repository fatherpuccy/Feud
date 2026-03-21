import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import NavBar from './components/NavBar';
import CreateFeud from './pages/CreateFeud';
import FeudPublic from './pages/FeudPublic';
import FeudPlay from './pages/FeudPlay';
import FeudConfirm from './pages/FeudConfirm';
import FeudMarketplace from './pages/FeudMarketplace';
import Profile from './pages/Profile';
// ...existing code...
import Winners from './pages/Winners';
import Notifications from './pages/Notifications';
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import ResetPassword from './pages/Auth/ResetPassword';
import AdminLogin from './pages/Admin/AdminLogin';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminAuthGuard from './components/AdminAuthGuard';
import Disclaimer from './pages/Disclaimer';
import Contact from './pages/Contact';
import { AuthProvider } from './hooks/useAuth';
import { useAuth } from './hooks/useAuth';
import { Sidebar, SidebarBody, SidebarLink, useSidebar } from './components/Sidebar';
import { LogOut, PlusCircle, User, Info, Mail, Trophy, Settings, FileText, Store, Wallet, Bell } from 'lucide-react';
import { motion } from 'framer-motion';
import SettingsPage from './pages/Settings';
import PayoutSetup from './pages/PayoutSetup';
import MobileNotice from './pages/MobileNotice';
import Guidelines from './pages/Guidelines';
import ReferralInfo from './pages/ReferralInfo';
import { getMissingRequiredSettingsFieldsFromUser } from './lib/profileCompleteness';
import { getMissingPayoutSetupCountFromUser, getPayoutSetupRoute } from './lib/payoutSetup';
import { getStoredAppLanguage, readAppLanguageFromSearch, setStoredAppLanguage } from './lib/appLanguage';
import { feudGetList } from './api/feudMarketplaceService';
import { feudGamingPlatformHostCommentNotificationsGET } from './api/feudgamingplatformService';

const WINNER_BADGE_FETCH_STATUSES = ["completed", "disputed", "cancelled"];
const WINNER_BADGE_DISPLAY_STATUSES = new Set(["completed", "disputed"]);

const normalizeStatus = (status) => String(status || "").trim().toLowerCase();

const feudHasWinner = (feud) => {
  if (!feud || typeof feud !== 'object') return false;
  if (feud.winner_feud_player_id != null) return true;
  if (feud.winner && typeof feud.winner === 'object') return true;
  if (feud.winner_details && typeof feud.winner_details === 'object') return true;
  return false;
};

const fetchAllUserFeudsByStatuses = async (userId, statuses = []) => {
  if (!userId) return [];

  const perPage = 100;
  const merged = new Map();

  for (const status of statuses) {
    let page = 1;
    while (true) {
      const payload = await feudGetList({ user_id: userId, status, page, per_page: perPage });
      const items = Array.isArray(payload) ? payload : payload?.items ?? [];

      items.forEach((feud) => {
        if (!feud?.id) return;
        merged.set(String(feud.id), feud);
      });

      const pagination = Array.isArray(payload) ? null : payload?.pagination;
      const total = Number(pagination?.total);
      const pageSize = Number(pagination?.page_size || perPage);
      const hasMoreFromPagination = pagination
        ? Boolean(pagination?.has_more) || (Number.isFinite(total) && page * pageSize < total)
        : null;
      const hasMore = hasMoreFromPagination == null ? items.length >= perPage : hasMoreFromPagination;

      if (!hasMore || items.length === 0) break;
      page += 1;
    }
  }

  return Array.from(merged.values());
};

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function AppSidebarContent() {
  const navigate = useNavigate();
  const { logout, user, loading } = useAuth();
  const { open, animate } = useSidebar();
  const [pendingWinnerOrdersCount, setPendingWinnerOrdersCount] = useState(0);
  const [commentNotificationCount, setCommentNotificationCount] = useState(0);

  const missingSettingsFieldsCount = useMemo(() => {
    if (loading || !user) return 0;
    return getMissingRequiredSettingsFieldsFromUser(user).length;
  }, [loading, user]);
  const missingPayoutSetupCount = useMemo(() => {
    if (loading || !user) return 0;
    return getMissingPayoutSetupCountFromUser(user);
  }, [loading, user]);
  const payoutSetupRoute = getPayoutSetupRoute();

  useEffect(() => {
    if (loading || !user?.id) {
      setPendingWinnerOrdersCount(0);
      return undefined;
    }

    let cancelled = false;

    const loadPendingWinnerOrdersCount = async () => {
      try {
        const mergedFeuds = await fetchAllUserFeudsByStatuses(user.id, WINNER_BADGE_FETCH_STATUSES);

        const feudsById = new Map();
        mergedFeuds.forEach((feud) => {
          if (!feud?.id) return;
          if (!WINNER_BADGE_DISPLAY_STATUSES.has(normalizeStatus(feud.status))) return;
          feudsById.set(String(feud.id), feud);
        });
        const closedFeuds = Array.from(feudsById.values());

        const pendingCount = closedFeuds.reduce((total, feud) => {
          if (!feudHasWinner(feud)) return total;

          const orderStatus = normalizeStatus(feud?.order_status);
          const orderNotSentYet = orderStatus === "" || orderStatus === "awaiting_tracking";
          return total + (orderNotSentYet ? 1 : 0);
        }, 0);

        if (!cancelled) setPendingWinnerOrdersCount(pendingCount);
      } catch (_) {
        if (!cancelled) setPendingWinnerOrdersCount(0);
      }
    };

    loadPendingWinnerOrdersCount();
    const intervalId = setInterval(loadPendingWinnerOrdersCount, 60000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [loading, user?.id]);

  useEffect(() => {
    if (loading || !user?.id) {
      setCommentNotificationCount(0);
      return undefined;
    }

    let cancelled = false;

    const loadCommentNotificationCount = async () => {
      try {
        const response = await feudGamingPlatformHostCommentNotificationsGET({ query: { page: 1, per_page: 100 } });
        const nextCount = Math.max(0, Number(response?.unaddressed_count || 0));
        if (!cancelled) setCommentNotificationCount(nextCount);
      } catch (_) {
        if (!cancelled) setCommentNotificationCount(0);
      }
    };

    loadCommentNotificationCount();
    const intervalId = setInterval(loadCommentNotificationCount, 30000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [loading, user?.id]);

  const links = [
    { label: 'Marketplace', href: '/marketplace', icon: <Store className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    { label: 'Create', href: '/create', icon: <PlusCircle className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    { label: 'Profile', href: '/profile', icon: <User className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    {
      label: 'Settings',
      href: '/settings',
      icon: <Settings className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />,
      badgeCount: missingSettingsFieldsCount,
      badgeAriaLabel: `${missingSettingsFieldsCount} required settings fields missing`,
    },
    {
      label: 'Payout Setup',
      href: '/settings/payout',
      icon: <Wallet className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />,
      badgeCount: missingPayoutSetupCount,
      badgeAriaLabel: missingPayoutSetupCount ? 'Payout setup is required' : '',
    },
    {
      label: 'Winners',
      href: '/winners',
      icon: <Trophy className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />,
      badgeCount: pendingWinnerOrdersCount,
      badgeAriaLabel: `${pendingWinnerOrdersCount} winner orders need action`,
    },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: <Bell className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />,
      badgeCount: commentNotificationCount,
      badgeAriaLabel: `${commentNotificationCount} Ask the Host comments need action`,
    },
    { label: 'Guidelines', href: '/guidelines', icon: <FileText className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    { label: 'Contact', href: '/contact', icon: <Mail className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    { label: 'Disclaimer', href: '/disclaimer', icon: <Info className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
  ];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <SidebarBody className="h-screen">
      <div className="flex h-full flex-col gap-6">
        <div className="flex items-center px-1 min-w-[2.5rem]">
          <Link
            to={payoutSetupRoute}
            className="relative group/sidebar inline-flex items-center justify-center"
            aria-label="Payout setup"
          >
            <img src="/favicon.ico" alt="Feud" className="h-10 w-10 shrink-0" />
            {!open && (
              <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover/sidebar:block z-50">
                <span className="inline-block whitespace-nowrap rounded-md bg-neutral-900 text-white text-xs px-2 py-1 shadow-lg">
                  Payout setup
                </span>
              </span>
            )}
          </Link>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          {links.map((link) => (
            <SidebarLink key={link.href} link={link} />
          ))}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 group/sidebar py-2 text-neutral-700 dark:text-neutral-200"
        >
          <div className="relative flex items-center justify-center">
            <LogOut className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />
            {!open && (
              <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover/sidebar:block z-50">
                <span className="inline-block whitespace-nowrap rounded-md bg-neutral-900 text-white text-xs px-2 py-1 shadow-lg">
                  Log out
                </span>
              </span>
            )}
          </div>

          <motion.span
            animate={{
              display: animate ? (open ? "inline-block" : "none") : "inline-block",
              opacity: animate ? (open ? 1 : 0) : 1,
            }}
            className="text-sm group-hover/sidebar:translate-x-1 transition duration-150 whitespace-pre inline-block !p-0 !m-0"
          >
            Log out
          </motion.span>
        </button>
      </div>
    </SidebarBody>
  );
}

function AppSidebar() {
  const keepCollapsed = () => {};
  return (
    <Sidebar animate open={false} setOpen={keepCollapsed}>
      <AppSidebarContent />
    </Sidebar>
  );
}

function AppShell() {
  const location = useLocation();
  const withLanguage = (path) => {
    const language = getStoredAppLanguage();
    const separator = path.includes('?') ? '&' : '?';
    return `${path}${separator}lang=${language}`;
  };
  const isAdminRoute = location.pathname.startsWith('/admin');
  const hideNav = location.pathname === '/login' || location.pathname === '/signup' || location.pathname === '/reset-password' || isAdminRoute;
  const disableMobileNotice = process.env.REACT_APP_DISABLE_MOBILE_NOTICE === 'true';
  const isMobileNotice = !disableMobileNotice && location.pathname === '/mobile-desktop';
  const { isAuthenticated } = useAuth();
  const isPublicFeud = location.pathname.startsWith('/feud');
  const isMarketplace = location.pathname === '/' || location.pathname.startsWith('/marketplace');
  const isDisclaimer = location.pathname === '/disclaimer';
  const showSidebar = !hideNav && !isPublicFeud && !isMarketplace && !isDisclaimer && !isMobileNotice;
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    const updateIsMobile = () => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      setIsMobile(window.matchMedia('(max-width: 767px)').matches);
    };
    updateIsMobile();
    window.addEventListener('resize', updateIsMobile);
    return () => window.removeEventListener('resize', updateIsMobile);
  }, []);

  useEffect(() => {
    const languageFromQuery = readAppLanguageFromSearch(location.search);
    if (languageFromQuery) {
      setStoredAppLanguage(languageFromQuery);
    }
  }, [location.search]);

  useEffect(() => {
    const connectReturn = sessionStorage.getItem("feudConnectReturn") === "1";
    if (connectReturn && isAuthenticated && location.pathname !== "/create") {
      navigate(withLanguage("/create"));
    }
  }, [isAuthenticated, location.pathname, navigate]);

  useEffect(() => {
    if (disableMobileNotice) return;
    const isMobileRestricted = !isPublicFeud && !isMarketplace;
    if (isAuthenticated && isMobile && isMobileRestricted && location.pathname !== '/mobile-desktop') {
      navigate(withLanguage('/mobile-desktop'), { replace: true });
    }
  }, [disableMobileNotice, isAuthenticated, isMobile, isMarketplace, isPublicFeud, location.pathname, navigate]);

  const mobileNoticeElement = disableMobileNotice
    ? <Navigate to={isAuthenticated ? withLanguage("/create") : withLanguage("/")} replace />
    : (
      <RequireAuth>
        <MobileNotice />
      </RequireAuth>
    );

  const routes = (
    <Routes>
      <Route path="/" element={<FeudMarketplace />} />
      <Route path="/feud/:slug/confirm" element={<FeudConfirm />} />
      <Route path="/feud/:slug" element={<FeudPublic />} />
      <Route path="/feud/:slug/play" element={<FeudPlay />} />
      <Route path="/marketplace" element={<FeudMarketplace />} />
      <Route path="/marketplace/section/:sectionSlug" element={<FeudMarketplace />} />
      <Route path="/marketplace/referral-info" element={<ReferralInfo />} />
      <Route path="/referral-info" element={<Navigate to="/marketplace/referral-info" replace />} />
      <Route path="/disclaimer" element={<Disclaimer />} />
      <Route
        path="/contact"
        element={(
          <RequireAuth>
            <Contact />
          </RequireAuth>
        )}
      />
      <Route
        path="/create"
        element={(
          <RequireAuth>
            <CreateFeud />
          </RequireAuth>
        )}
      />
      <Route
        path="/create/:feudId"
        element={(
          <RequireAuth>
            <CreateFeud />
          </RequireAuth>
        )}
      />
      <Route
        path="/profile"
        element={(
          <RequireAuth>
            <Profile />
          </RequireAuth>
        )}
      />
      <Route
        path="/settings"
        element={(
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>
        )}
      />
      <Route
        path="/settings/payout"
        element={(
          <RequireAuth>
            <PayoutSetup />
          </RequireAuth>
        )}
      />
      <Route
        path="/design/:feudId"
        element={(
          <RequireAuth>
            {/* FeudDesign component removed */}
          </RequireAuth>
        )}
      />
      <Route
        path="/winners"
        element={(
          <RequireAuth>
            <Winners />
          </RequireAuth>
        )}
      />
      <Route
        path="/notifications"
        element={(
          <RequireAuth>
            <Notifications />
          </RequireAuth>
        )}
      />
      <Route
        path="/guidelines"
        element={(
          <RequireAuth>
            <Guidelines />
          </RequireAuth>
        )}
      />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin/dashboard"
        element={(
          <AdminAuthGuard>
            <AdminDashboard />
          </AdminAuthGuard>
        )}
      />
      <Route path="/mobile-desktop" element={mobileNoticeElement} />
      <Route path="/disclaimer" element={<Disclaimer />} />
      <Route path="/legacy-landing" element={<Navigate to={withLanguage("/")} replace />} />
      <Route path="*" element={<Navigate to={withLanguage("/create")} replace />} />
    </Routes>
  );

  return (
    <div className="relative min-h-screen flex flex-col">
      {showSidebar ? (
        <div className="flex flex-1 min-h-screen w-full">
          <div className="dark">
            <AppSidebar />
          </div>
          <main className="page-shell flex-1 min-w-0">
            {routes}
          </main>
        </div>
      ) : (
        <>
          {isDisclaimer && <NavBar />}
          <main className="page-shell flex-1">
            {routes}
          </main>
        </>
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
