import { Link, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../hooks/useAuth";

export default function NavBar() {
  const { user } = useAuth();
  const logoUrl = `${process.env.PUBLIC_URL || ""}/feud-logo.png`;
  const navItem = ({ isActive }) =>
    [
      "px-3 py-2 rounded-md text-sm font-medium",
      "transition-colors duration-200",
      "drop-shadow-sm",
      isActive ? "text-orange-500" : "text-orange-300 hover:text-orange-400",
    ].join(" ");

  return (
    <motion.nav
      className="absolute inset-x-0 top-0 z-50 w-full bg-transparent pointer-events-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img
              src={logoUrl}
              alt="FEUD"
              className="w-[200px] h-[112px] object-contain"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = `${process.env.PUBLIC_URL || ""}/logo192.png`;
              }}
            />
          </Link>

          <div className="flex items-center gap-2">
            <NavLink to="/" className={navItem} end>
              Home
            </NavLink>
            <NavLink to="/feuds" className={navItem}>
              Discover
            </NavLink>
            <NavLink to="/create" className={navItem}>
              Create
            </NavLink>
            {user && (
              <NavLink to="/dashboard" className={navItem}>
                Dashboard
              </NavLink>
            )}
            {!user && (
              <NavLink to="/login" className={navItem}>
                Log In
              </NavLink>
            )}
            {user && (
              <NavLink to="/profile" className={navItem}>
                Profile
              </NavLink>
            )}
          </div>
        </div>
      </div>
    </motion.nav>
  );
}
