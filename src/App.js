import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import AdminAuthGuard from './components/AdminAuthGuard';
import MonetagInPagePush from './components/MonetagInPagePush';
import { Loading } from './components/Loading';
import { AuthProvider } from './hooks/useAuth';
import { useAuth } from './hooks/useAuth';
import { Sidebar, SidebarBody, SidebarLink, useSidebar } from './components/Sidebar';
import { LogOut, PlusCircle, User, Info, Mail, Trophy, Settings, FileText, Store, Bell, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import { getMissingRequiredSettingsFieldsFromUser } from './lib/profileCompleteness';
import { getStoredAppLanguage, readAppLanguageFromSearch, setStoredAppLanguage } from './lib/appLanguage';
import { feudGetList } from './api/feudMarketplaceService';
import { feudGamingPlatformHostCommentNotificationsGET } from './api/feudgamingplatformService';

// Route-level code splitting: each page becomes its own chunk so that
// initial navigation no longer has to download/parse every page in the app.
// In CRA dev this also avoids compiling every page on startup.
const CreateFeud = lazy(() => import('./pages/CreateFeud'));
const FeudPublic = lazy(() => import('./pages/FeudPublic'));
const FeudPlay = lazy(() => import('./pages/FeudPlay'));
const FeudConfirm = lazy(() => import('./pages/FeudConfirm'));
const FeudMarketplace = lazy(() => import('./pages/FeudMarketplace'));
const Profile = lazy(() => import('./pages/Profile'));
const Winners = lazy(() => import('./pages/Winners'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Login = lazy(() => import('./pages/Auth/Login'));
const Signup = lazy(() => import('./pages/Auth/Signup'));
const ResetPassword = lazy(() => import('./pages/Auth/ResetPassword'));
const FeudPlayerResetPassword = lazy(() => import('./pages/Auth/FeudPlayerResetPassword'));
const AdminLogin = lazy(() => import('./pages/Admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard'));
const Disclaimer = lazy(() => import('./pages/Disclaimer'));
const Contact = lazy(() => import('./pages/Contact'));
const PublicHostProfile = lazy(() => import('./pages/PublicHostProfile'));
const SettingsPage = lazy(() => import('./pages/Settings'));
const Guidelines = lazy(() => import('./pages/Guidelines'));
const ReferralInfo = lazy(() => import('./pages/ReferralInfo'));
const HowItWorks = lazy(() => import('./pages/HowItWorks'));
const FAQ = lazy(() => import('./pages/FAQ'));
const About = lazy(() => import('./pages/About'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const Terms = lazy(() => import('./pages/Terms'));
const GameGuides = lazy(() => import('./pages/GameGuides'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const AstrayGuide = lazy(() => import('./pages/guides/AstrayGuide'));
const RoadHopperGuide = lazy(() => import('./pages/guides/RoadHopperGuide'));
const TiltMazeGuide = lazy(() => import('./pages/guides/TiltMazeGuide'));
const HexahedralGuide = lazy(() => import('./pages/guides/HexahedralGuide'));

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
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function AppSidebarContent() {
  const navigate = useNavigate();
  const { logout, user, loading } = useAuth();
  const { open, animate, mobileOpen } = useSidebar();
  const [pendingWinnerOrdersCount, setPendingWinnerOrdersCount] = useState(0);
  const [commentNotificationCount, setCommentNotificationCount] = useState(0);

  const missingSettingsFieldsCount = useMemo(() => {
    if (loading || !user) return 0;
    return getMissingRequiredSettingsFieldsFromUser(user).length;
  }, [loading, user]);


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
    { label: 'My Public Page', href: `/host/${user?.id}`, icon: <Globe className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    {
      label: 'Settings',
      href: '/settings',
      icon: <Settings className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />,
      badgeCount: missingSettingsFieldsCount,
      badgeAriaLabel: `${missingSettingsFieldsCount} required settings fields missing`,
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
          <img src="/favicon.ico" alt="Feud" className="h-10 w-10 shrink-0" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          {links.map((link) => (
            <SidebarLink key={link.href} link={link} />
          ))}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className={`flex w-full items-center gap-2 group/sidebar py-2 text-neutral-700 dark:text-neutral-200 ${mobileOpen ? 'justify-start px-2' : 'justify-center'}`}
        >
          <div className="relative flex items-center justify-center">
            <LogOut className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />
            {!open && !mobileOpen && (
              <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover/sidebar:block z-50">
                <span className="inline-block whitespace-nowrap rounded-md bg-neutral-900 text-white text-xs px-2 py-1 shadow-lg">
                  Log out
                </span>
              </span>
            )}
          </div>

          <motion.span
            animate={{
              display: animate ? ((open || mobileOpen) ? "inline-block" : "none") : "inline-block",
              opacity: animate ? ((open || mobileOpen) ? 1 : 0) : 1,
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
  const { isAuthenticated } = useAuth();
  const isPublicFeud = location.pathname.startsWith('/feud') || location.pathname.startsWith('/host');
  // Monetag In-Page Push loads everywhere EXCEPT the gameplay screen and the
  // auth/admin pages, so it never floats over a running game or a login form.
  const isPlayPage = /^\/feud\/[^/]+\/play\/?$/.test(location.pathname);
  const isMarketplace = location.pathname === '/' || location.pathname.startsWith('/marketplace');
  const isContentPage = ['/how-it-works', '/faq', '/about', '/privacy', '/terms', '/disclaimer'].includes(location.pathname)
    || location.pathname === '/guides'
    || location.pathname.startsWith('/guides/')
    || location.pathname === '/blog'
    || location.pathname.startsWith('/blog/');
  const showSidebar = !hideNav && !isPublicFeud && !isMarketplace && !isContentPage;
  const navigate = useNavigate();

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

  const routes = (
    <Suspense fallback={<Loading />}>
      <Routes>
      <Route path="/" element={<FeudMarketplace />} />
      <Route path="/feud/:slug/confirm" element={<FeudConfirm />} />
      <Route path="/feud/:slug/reset-password" element={<FeudPlayerResetPassword />} />
      <Route path="/feud/:slug" element={<FeudPublic />} />
      <Route path="/feud/:slug/play" element={<FeudPlay />} />
      <Route path="/host/:userId" element={<PublicHostProfile />} />
      <Route path="/marketplace" element={<FeudMarketplace />} />
      <Route path="/marketplace/section/:sectionSlug" element={<FeudMarketplace />} />
      <Route path="/marketplace/referral-info" element={<ReferralInfo />} />
      <Route path="/referral-info" element={<Navigate to="/marketplace/referral-info" replace />} />
      <Route path="/disclaimer" element={<Disclaimer />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/faq" element={<FAQ />} />
      <Route path="/guides" element={<GameGuides />} />
      <Route path="/guides/astray" element={<AstrayGuide />} />
      <Route path="/guides/road-hopper" element={<RoadHopperGuide />} />
      {/* Game renamed 2026-07: permanent client-side redirect from the old guide URL. */}
      <Route path="/guides/crossy-road" element={<Navigate to="/guides/road-hopper" replace />} />
      <Route path="/guides/tilt-maze" element={<TiltMazeGuide />} />
      <Route path="/guides/hexahedral" element={<HexahedralGuide />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/about" element={<About />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<Terms />} />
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
      <Route path="/mobile-desktop" element={<Navigate to={withLanguage("/")} replace />} />
      <Route path="/disclaimer" element={<Disclaimer />} />
      <Route path="/legacy-landing" element={<Navigate to={withLanguage("/")} replace />} />
      <Route path="*" element={<Navigate to={withLanguage("/create")} replace />} />
    </Routes>
    </Suspense>
  );

  return (
    <div className="relative min-h-screen flex flex-col">
      {!hideNav && !isPlayPage && <MonetagInPagePush />}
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
          <main className="page-shell flex-1">
            {routes}
          </main>
        </>
      )}
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
