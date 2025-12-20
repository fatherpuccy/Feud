import { useEffect, useState } from "react";

// Floating toggle styled from Uiverse.io (m1her)
// Applies a 'dark-mode' class on <html> and persists preference
export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("theme");
      const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const startDark = stored ? stored === "dark" : prefersDark;
      setIsDark(startDark);
      applyHtmlClass(startDark);
    } catch (_) {
      // no-op
    }
  }, []);

  const applyHtmlClass = (dark) => {
    const root = document.documentElement;
    if (!root) return;
    if (dark) root.classList.add("dark-mode");
    else root.classList.remove("dark-mode");
  };

  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    applyHtmlClass(next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch (_) {
      // ignore storage issues
    }
  };

  const switchId = "theme-switch";

  return (
    <div className="no-invert fixed bottom-4 right-4 z-50 scale-[0.375] origin-bottom-right">
      {/* Container from Uiverse snippet */}
      <div className="w-48 aspect-video rounded-xl has-[:checked]:bg-[#3a3347] bg-[#ebe6ef] border-4 border-[#121331] shadow-lg">
        <div className="flex h-full w-full px-2 items-center gap-x-2">
          <div className="w-6 h-6 flex-shrink-0 rounded-full border-4 border-[#121331]"></div>
          <label
            htmlFor={switchId}
            className="has-[:checked]:scale-x-[-1] w-full h-10 border-4 border-[#121331] rounded cursor-pointer"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            <input
              type="checkbox"
              id={switchId}
              className="hidden"
              checked={isDark}
              onChange={toggle}
              aria-label="Toggle dark mode"
            />
            <div className="w-full h-full bg-[#f24c00] relative">
              <div className="w-0 h-0 z-20 border-l-[24px] border-l-transparent border-r-[24px] border-r-transparent border-t-[20px] border-t-[#121331] relative">
                <div className="w-0 h-0 absolute border-l-[18px] border-l-transparent border-r-[18px] border-r-transparent border-t-[15px] border-t-[#e44901] -top-5 -left-[18px]"></div>
              </div>
              <div className="w-[24px] h-9 z-10 absolute top-[9px] left-0 bg-[#f24c00] border-r-2 border-b-4 border-[#121331] transform skew-y-[39deg]"></div>
              <div className="w-[25px] h-9 z-10 absolute top-[9px] left-[24px] bg-[#c44002] border-r-4 border-l-2 border-b-4 border-[#121331] transform skew-y-[-39deg]"></div>
            </div>
          </label>
          <div className="w-6 h-1 flex-shrink-0 bg-[#121331] rounded-full"></div>
        </div>
      </div>
    </div>
  );
}
