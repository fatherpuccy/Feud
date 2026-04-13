import { createContext, useContext, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "../lib/utils";

// Aurora Background Component
const AuroraBackground = ({ isDarkMode }) => {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 opacity-50"
        style={{
          background: isDarkMode
            ? "radial-gradient(ellipse 80% 80% at 50% -20%, rgba(120, 119, 198, 0.3), rgba(255, 255, 255, 0))"
            : "radial-gradient(ellipse 80% 80% at 50% -20%, rgba(120, 119, 198, 0.3), rgba(255, 255, 255, 0))",
        }}
      />
      <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="blur">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" />
          </filter>
        </defs>
        <circle cx="10%" cy="20%" r="300" fill="rgba(139, 92, 246, 0.1)" filter="url(#blur)" className="animate-pulse" style={{ animationDuration: "8s" }} />
        <circle cx="90%" cy="80%" r="250" fill="rgba(236, 72, 153, 0.1)" filter="url(#blur)" className="animate-pulse" style={{ animationDuration: "10s", animationDelay: "2s" }} />
        <circle cx="50%" cy="50%" r="200" fill="rgba(99, 102, 241, 0.1)" filter="url(#blur)" className="animate-pulse" style={{ animationDuration: "12s", animationDelay: "4s" }} />
      </svg>
    </div>
  );
};

const SidebarContext = createContext(undefined);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({ children, open: openProp, setOpen: setOpenProp, animate = true }) => {
  const [openState, setOpenState] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate, mobileOpen, setMobileOpen }}>
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({ children, open, setOpen, animate }) => {
  return (
    <SidebarProvider open={open} setOpen={setOpen} animate={animate}>
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = (props) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar {...props} />
    </>
  );
};

export const DesktopSidebar = ({ className, children, ...props }) => {
  const { open, setOpen, animate } = useSidebar();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const checkDarkMode = () => {
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    };

    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      className={cn(
        "h-screen px-2 py-4 hidden md:flex md:flex-col bg-neutral-100 dark:bg-neutral-800 w-[300px] flex-shrink-0 sticky top-0 relative",
        className
      )}
      animate={{
        width: animate ? (open ? "300px" : "60px") : "300px",
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      {...props}
    >
      <AuroraBackground isDarkMode={isDarkMode} />
      <div className="relative z-10 flex h-full flex-col">
        {children}
      </div>
    </motion.div>
  );
};

export const MobileSidebar = ({ className, children }) => {
  const { mobileOpen, setMobileOpen } = useSidebar();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, setMobileOpen]);

  return (
    <>
      {/* Floating hamburger button — visible only on mobile */}
      <button
        type="button"
        className="fixed top-3 left-3 z-50 md:hidden flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-neutral-800 shadow-md border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[99] md:hidden bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Slide-in navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className={cn(
              "fixed inset-y-0 left-0 w-72 z-[100] flex flex-col shadow-2xl md:hidden bg-white dark:bg-neutral-900 overflow-y-auto",
              className
            )}
          >
            <button
              type="button"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export const SidebarLink = ({ link, className, ...props }) => {
  const { open, animate, mobileOpen } = useSidebar();
  const location = useLocation();
  const badgeCount = Number.isFinite(Number(link?.badgeCount)) ? Math.max(0, Math.floor(Number(link.badgeCount))) : 0;
  const badgeLabel = badgeCount > 99 ? "99+" : String(badgeCount);
  const badgeAriaLabel =
    link?.badgeAriaLabel || `${badgeCount} ${String(link?.label || "sidebar")} notifications`;
  const isActive =
    location.pathname === link.href ||
    location.pathname.startsWith(`${link.href}/`);
  return (
    <Link
      to={link.href}
      className={cn(
        "relative flex w-full items-center gap-2 group/sidebar py-2 rounded-md",
        mobileOpen ? "justify-start px-2" : "justify-center",
        isActive ? "text-orange-600 dark:text-orange-300" : "text-neutral-700 dark:text-neutral-200",
        className
      )}
      aria-current={isActive ? "page" : undefined}
      {...props}
    >
      <AnimatePresence>
        {isActive && (
          <motion.span
            layoutId="sidebar-active-indicator"
            initial={{ opacity: 0, scaleY: 0.4 }}
            animate={{ opacity: 1, scaleY: 1 }}
            exit={{ opacity: 0, scaleY: 0.4 }}
            transition={{ duration: 0.15 }}
            className="absolute top-1/2 -right-2 h-10 w-[3px] -translate-y-1/2 -mt-5 rounded-full bg-orange-500 shadow-sm dark:bg-orange-400"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <div className="relative flex items-center justify-center text-current">
        {link.icon}
        {badgeCount > 0 && (
          <span
            className="absolute -right-2 -top-2 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white"
            aria-label={badgeAriaLabel}
          >
            {badgeLabel}
          </span>
        )}
        {/* Tooltip shown when sidebar is collapsed on hover, not shown in mobile drawer */}
        {!open && !mobileOpen && (
          <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover/sidebar:block z-50">
            <span className="inline-block whitespace-nowrap rounded-md bg-neutral-900 text-white text-xs px-2 py-1 shadow-lg">
              {link.label}
            </span>
          </span>
        )}
      </div>

      <motion.span
        animate={{
          display: animate ? ((open || mobileOpen) ? "inline-block" : "none") : "inline-block",
          opacity: animate ? ((open || mobileOpen) ? 1 : 0) : 1,
        }}
        className={cn(
          "text-sm group-hover/sidebar:translate-x-1 transition duration-150 whitespace-pre inline-block !p-0 !m-0",
          isActive ? "text-orange-700 dark:text-orange-200" : "text-neutral-700 dark:text-neutral-200"
        )}
      >
        {link.label}
      </motion.span>
    </Link>
  );
};
