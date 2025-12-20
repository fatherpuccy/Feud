import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar';
import Games from './pages/Games';
import Landing from './pages/Landing';
import GameWait from './pages/GameWait';
import Profile from './pages/Profile';
import PlayerProfile from './pages/PlayerProfile';
import Contact from './pages/Contact';
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import Disclaimer from './pages/Disclaimer';
import { AuthProvider } from './hooks/useAuth';
import ThemeToggle from './components/ThemeToggle';

function AppShell() {
  const location = useLocation();
  const hideNav = location.pathname === '/login' || location.pathname === '/signup';

  return (
    <div className="relative min-h-screen flex flex-col">
      {!hideNav && <NavBar />}
      <main className={`page-shell flex-1 ${hideNav ? '' : 'pt-16 md:pt-20'}`}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/games" element={<Games />} />
          <Route path="/game/:id/wait" element={<GameWait />} />
          <Route path="/profile" element={<Profile />} />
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
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
