import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import NavBar from './components/NavBar';
import CreateFeud from './pages/CreateFeud';
import FeudPublic from './pages/FeudPublic';
import FeudPlay from './pages/FeudPlay';
import FeudConfirm from './pages/FeudConfirm';
import FeudMarketplace from './pages/FeudMarketplace';
import Landing from './pages/Landing';
import Profile from './pages/Profile';
// ...existing code...
import Winners from './pages/Winners';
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
import ThemeToggle from './components/ThemeToggle';
import { Sidebar, SidebarBody, SidebarLink, useSidebar } from './components/Sidebar';
import { LogOut, PlusCircle, User, Info, Mail, Trophy, Settings, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import SettingsPage from './pages/Settings';
import MobileNotice from './pages/MobileNotice';
import Guidelines from './pages/Guidelines';

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function AppSidebarContent() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { open, animate } = useSidebar();
  const links = [
    { label: 'Create', href: '/create', icon: <PlusCircle className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    { label: 'Profile', href: '/profile', icon: <User className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    { label: 'Settings', href: '/settings', icon: <Settings className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
    { label: 'Winners', href: '/winners', icon: <Trophy className="h-5 w-5 text-neutral-600 dark:text-neutral-300" /> },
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
  const isAdminRoute = location.pathname.startsWith('/admin');
  const hideNav = location.pathname === '/login' || location.pathname === '/signup' || location.pathname === '/reset-password' || isAdminRoute;
  const disableMobileNotice = process.env.REACT_APP_DISABLE_MOBILE_NOTICE === 'true';
  const isMobileNotice = !disableMobileNotice && location.pathname === '/mobile-desktop';
  const isLanding = location.pathname === '/';
  const { isAuthenticated } = useAuth();
  const isPublicFeud = location.pathname.startsWith('/feud');
  const isMarketplace = location.pathname.startsWith('/marketplace');
  const isDisclaimer = location.pathname === '/disclaimer';
  const showSidebar = !hideNav && !isLanding && !isPublicFeud && !isMarketplace && !isDisclaimer && !isMobileNotice;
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
    const connectReturn = sessionStorage.getItem("feudConnectReturn") === "1";
    if (connectReturn && isAuthenticated && location.pathname !== "/create") {
      navigate("/create");
    }
  }, [isAuthenticated, location.pathname, navigate]);

  useEffect(() => {
    if (disableMobileNotice) return;
    const isMobileRestricted = !isPublicFeud && !isMarketplace;
    if (isAuthenticated && isMobile && isMobileRestricted && location.pathname !== '/mobile-desktop') {
      navigate('/mobile-desktop', { replace: true });
    }
  }, [disableMobileNotice, isAuthenticated, isMobile, isMarketplace, isPublicFeud, location.pathname, navigate]);

  const mobileNoticeElement = disableMobileNotice
    ? <Navigate to={isAuthenticated ? "/create" : "/"} replace />
    : (
      <RequireAuth>
        <MobileNotice />
      </RequireAuth>
    );

  const routes = (
    <Routes>
      <Route
        path="/"
        element={
          isAuthenticated
            ? (isMobile ? <Navigate to="/mobile-desktop" replace /> : <Navigate to="/profile" replace />)
            : <Landing />
        }
      />
      <Route path="/feud/:slug/confirm" element={<FeudConfirm />} />
      <Route path="/feud/:slug" element={<FeudPublic />} />
      <Route path="/feud/:slug/play" element={<FeudPlay />} />
      <Route path="/marketplace" element={<FeudMarketplace />} />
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
      <Route path="/legacy-landing" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/create" replace />} />
    </Routes>
  );

  return (
    <div className="relative min-h-screen flex flex-col">
      {showSidebar ? (
        <div className="flex flex-1 min-h-screen w-full" style={{ background: "#ffffff", "--feud-page-bg": "#ffffff" }}>
          <AppSidebar />
          <main className="page-shell flex-1 min-w-0" style={{ background: "#ffffff", "--feud-page-bg": "#ffffff" }}>
            {routes}
          </main>
        </div>
      ) : (
        <>
          {(isLanding || isDisclaimer) && <NavBar />}
          <main className="page-shell flex-1">
            {routes}
          </main>
        </>
      )}
      {/* Global discreet dark mode toggle (hidden on auth/admin flows) */}
      {!isPublicFeud && !isMarketplace && !isMobileNotice && !hideNav && <ThemeToggle />}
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
