import { Link, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../hooks/useAuth";
import Button from "./ui/button";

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
      <div className="w-full px-4 sm:px-6 lg:px-8 lg:max-w-7xl lg:mx-auto">
        <div className="flex h-20 sm:h-16 items-center justify-between pr-3 sm:pr-0 pl-0">
          <Link to="/" className="flex items-center gap-2 ml-0 sm:ml-0 shrink-0 h-full">
            <img
              src={logoUrl}
              alt="FEUD"
              className="h-[50px] sm:h-[70px] w-auto object-contain transform scale-[1.7] sm:scale-[2] origin-left"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = `${process.env.PUBLIC_URL || ""}/logo192.png`;
              }}
            />
          </Link>

          <div className="flex items-center gap-4">
            {user && (
              <NavLink to="/feuds" className={navItem}>
                Discover
              </NavLink>
            )}
            {!user && (
              <Link to="/login">
                <Button variant="primary" size="sm" className="shadow-lg hover:shadow-orange-500/20">
                  Log In
                </Button>
              </Link>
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
