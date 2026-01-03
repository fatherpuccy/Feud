import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar';
import Games from './pages/Games';
import Feuds from './pages/Feuds';
import FeudDetail from './pages/FeudDetail';
import FeudPlay from './pages/FeudPlay';
import FeudConfirm from './pages/FeudConfirm';
import CreateFeud from './pages/CreateFeud';
import SellerDashboard from './pages/SellerDashboard';
import Landing from './pages/Landing';
import GameWait from './pages/GameWait';
import Profile from './pages/Profile';
import PlayerProfile from './pages/PlayerProfile';
import Contact from './pages/Contact';
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import Disclaimer from './pages/Disclaimer';
import { AuthProvider } from './hooks/useAuth';
import { useAuth } from './hooks/useAuth';
import ThemeToggle from './components/ThemeToggle';

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function AppShell() {
  const location = useLocation();
  const hideNav = location.pathname === '/login' || location.pathname === '/signup';
  const isLanding = location.pathname === '/';
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-screen flex flex-col">
      {!hideNav && <NavBar />}
      <main className={`page-shell flex-1 ${hideNav || isLanding ? '' : 'pt-16 md:pt-20'}`}>
        <Routes>
          <Route path="/" element={isAuthenticated ? <Navigate to="/feuds" replace /> : <Landing />} />
          <Route
            path="/feuds"
            element={(
              <RequireAuth>
                <Feuds />
              </RequireAuth>
            )}
          />
          <Route
            path="/feud/:id"
            element={(
              <RequireAuth>
                <FeudDetail />
              </RequireAuth>
            )}
          />
          <Route
            path="/feud/:id/play"
            element={(
              <RequireAuth>
                <FeudPlay />
              </RequireAuth>
            )}
          />
          <Route
            path="/feud/:id/confirm"
            element={(
              <RequireAuth>
                <FeudConfirm />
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
          <Route path="/dashboard" element={<Navigate to="/profile" replace />} />
          <Route path="/games" element={<Navigate to="/feuds" replace />} />
          <Route path="/legacy-landing" element={<Navigate to="/" replace />} />
          <Route path="/game/:id/wait" element={<GameWait />} />
          <Route
            path="/profile"
            element={(
              <RequireAuth>
                <Profile />
              </RequireAuth>
            )}
          />
          <Route path="/player/:id" element={<PlayerProfile />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/disclaimer" element={<Disclaimer />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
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
