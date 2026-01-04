import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import NavBar from './components/NavBar';
import CreateFeud from './pages/CreateFeud';
import Landing from './pages/Landing';
import Profile from './pages/Profile';
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import { AuthProvider } from './hooks/useAuth';
import { useAuth } from './hooks/useAuth';
import ThemeToggle from './components/ThemeToggle';
import { Sidebar, SidebarBody, SidebarLink, useSidebar } from './components/Sidebar';
import { LogOut, PlusCircle, User } from 'lucide-react';
import { motion } from 'framer-motion';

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
          className="flex items-center justify-start gap-2 group/sidebar py-2 text-neutral-700 dark:text-neutral-200"
        >
          <LogOut className="h-5 w-5 text-neutral-600 dark:text-neutral-300" />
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
  const hideNav = location.pathname === '/login' || location.pathname === '/signup';
  const isLanding = location.pathname === '/';
  const { isAuthenticated } = useAuth();
  const showSidebar = !hideNav && !isLanding;

  const routes = (
    <Routes>
      <Route path="/" element={isAuthenticated ? <Navigate to="/create" replace /> : <Landing />} />
      <Route
        path="/create"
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
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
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
          {isLanding && <NavBar />}
          <main className="page-shell flex-1">
            {routes}
          </main>
        </>
      )}
      {/* Global discreet dark mode toggle */}
      <ThemeToggle />
    </div>
  );
}

function App() {
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const evaluateDevice = () => {
      const width = window.innerWidth;
      const supportsHover = window.matchMedia?.('(hover: hover)').matches;
      const finePointer = window.matchMedia?.('(pointer: fine)').matches;
      const desktopSized = width >= 1024;

      setIsDesktop(desktopSized && (supportsHover || finePointer));
    };

    evaluateDevice();
    window.addEventListener('resize', evaluateDevice);

    return () => window.removeEventListener('resize', evaluateDevice);
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        {isDesktop ? (
          <AppShell />
        ) : (
          <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 px-6">
            <div className="max-w-lg text-center space-y-4">
              <img
                src="/feud-logo.png"
                alt="Feud"
                className="mx-auto h-24 w-auto"
              />
              <p className="text-xs uppercase tracking-[0.4em] text-neutral-400">Desktop Only</p>
              <h1 className="text-3xl font-semibold">Feud runs best on desktop.</h1>
              <p className="text-base text-neutral-300">
                Please open this site on a desktop or laptop to continue.
              </p>
            </div>
          </div>
        )}
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
