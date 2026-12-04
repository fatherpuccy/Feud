import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import AdminAuthGuard from './components/AdminAuthGuard';
import { Loading } from './components/Loading';
import { AuthProvider } from './hooks/useAuth';
import { useAuth } from './hooks/useAuth';
import { Sidebar, SidebarBody, SidebarLink, useSidebar } from './components/Sidebar';
import { LogOut, PlusCircle, User, Info, Mail, Trophy, Settings, Home, Bell, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import { getStoredAppLanguage, readAppLanguageFromSearch, setStoredAppLanguage } from './lib/appLanguage';
import { useHostPanelBadges } from './hooks/useHostPanelBadges';
import { initNativeApp } from './lib/nativeApp';

// Route-level code splitting: each page becomes its own chunk so that
// initial navigation no longer has to download/parse every page in the app.
// In CRA dev this also avoids compiling every page on startup.
const CreateFeud = lazy(() => import('./pages/CreateFeud'));
const FeudPublic = lazy(() => import('./pages/FeudPublic'));
const FeudPlay = lazy(() => import('./pages/FeudPlay'));
const FeudConfirm = lazy(() => import('./pages/FeudConfirm'));
const FeudMarketplace = lazy(() => import('./pages/FeudMarketplace'));
const FeudHome = lazy(() => import('./pages/FeudHome'));
const HomeLayout = lazy(() => import('./pages/FeudHome').then((m) => ({ default: m.HomeLayout })));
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
const ReferralInfo = lazy(() => import('./pages/ReferralInfo'));
const HowItWorks = lazy(() => import('./pages/HowItWorks'));
const FAQ = lazy(() => import('./pages/FAQ'));
const About = lazy(() => import('./pages/About'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const Terms = lazy(() => import('./pages/Terms'));
const AppReturn = lazy(() => import('./pages/AppReturn'));
const GameGuides = lazy(() => import('./pages/GameGuides'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const AstrayGuide = lazy(() => import('./pages/guides/AstrayGuide'));
const RoadHopperGuide = lazy(() => import('./pages/guides/RoadHopperGuide'));
const TiltMazeGuide = lazy(() => import('./pages/guides/TiltMazeGuide'));
const HexahedralGuide = lazy(() => import('./pages/guides/HexahedralGuide'));
const RainbowRacersGuide = lazy(() => import('./pages/guides/RainbowRacersGuide'));

function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

// Keyed by slug so moving from one FEUD to another inside the home layout
// starts the page fresh instead of carrying over the previous FEUD's state.
function FeudPublicRoute() {
  const { slug } = useParams();
  return <FeudPublic key={slug} />;
}

function AppSidebarContent() {
  const navigate = useNavigate();
  const { logout, user, loading } = useAuth();
  const { open, animate, mobileOpen } = useSidebar();
  const { missingSettingsFieldsCount, pendingWinnerOrdersCount, commentNotificationCount } = useHostPanelBadges(user, loading);

  const links = [
    { label: 'Home', href: '/', icon: <Home className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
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
  const hideNav = location.pathname === '/login' || location.pathname === '/signup' || location.pathname === '/reset-password' || location.pathname === '/app-return' || isAdminRoute;
  const { isAuthenticated } = useAuth();
  const isPublicFeud = location.pathname.startsWith('/feud') || location.pathname.startsWith('/host');
  const isMarketplace = location.pathname === '/' || location.pathname.startsWith('/marketplace') || location.pathname === '/home';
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
      {/* Home and FEUD pages share the home header and left menu. */}
      <Route element={<HomeLayout />}>
        <Route path="/" element={<FeudHome />} />
        <Route path="/home" element={<FeudHome />} />
        <Route path="/feud/:slug" element={<FeudPublicRoute />} />
      </Route>
      <Route path="/feud/:slug/confirm" element={<FeudConfirm />} />
      <Route path="/feud/:slug/reset-password" element={<FeudPlayerResetPassword />} />
      <Route path="/feud/:slug/play" element={<FeudPlay />} />
      <Route path="/host/:userId" element={<PublicHostProfile />} />
      <Route path="/marketplace" element={<FeudMarketplace />} />
      <Route path="/home-preview" element={<Navigate to="/" replace />} />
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
      <Route path="/guides/rainbow-racers" element={<RainbowRacersGuide />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/about" element={<About />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/app-return" element={<AppReturn />} />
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

// iOS/Android app only: status bar, back button, in-app links. Does nothing on
// the website.
function NativeAppBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    let cleanup = () => {};
    let cancelled = false;
    initNativeApp(navigate).then((fn) => {
      if (cancelled) fn();
      else cleanup = fn;
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [navigate]);
  return null;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NativeAppBridge />
        <ScrollToTop />
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
