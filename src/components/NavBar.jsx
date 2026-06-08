import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../hooks/useAuth";

export default function NavBar() {
  const { user } = useAuth();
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
      <div className="w-full px-4 sm:px-6 lg:px-8 lg:max-w-7xl lg:mx-auto">
        <div className="flex h-20 sm:h-16 items-center justify-between pr-3 sm:pr-0 pl-0">
          <div className="flex-1"></div>

          <div className="flex items-center gap-4">
            {user && (
              <NavLink to="/feuds" className={navItem}>
                Discover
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
