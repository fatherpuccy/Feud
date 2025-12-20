import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function BottomSlidePanel() {
  const [open, setOpen] = useState(false);

  const toggle = () => setOpen((v) => !v);

  return (
    <>
      {/* Floating toggle button, always visible */}
      <motion.button
        onClick={toggle}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 h-12 w-12 flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        aria-label={open ? "Close panel" : "Open panel"}
        initial={false}
        animate={{}}
        style={{ background: 'transparent', border: 'none' }}
      >
        <motion.svg
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          width="40"
          height="40"
          viewBox="0 0 24 24"
          className="chevron-svg drop-shadow"
        >
          <polyline points="6 14 12 8 18 14" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </motion.button>

      {/* Slide-up panel */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            className="fixed bottom-0 left-0 w-full z-40"
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <div className="mx-auto max-w-4xl px-4 pb-6">
              <div className="h-[45vh] bg-white/10 backdrop-blur-lg rounded-t-2xl shadow-lg border border-white/10 overflow-hidden">
                <div className="p-4">
                  <div className="text-white/90 text-lg font-semibold">Announcements</div>
                  <p className="mt-2 text-white/80 text-sm">
                    Welcome to Feud. This space can display game rules, event announcements,
                    or special updates. Content here is placeholder for now.
                  </p>
                  <ul className="mt-4 space-y-2 text-white/80 text-sm list-disc list-inside">
                    <li>New rounds launch regularly — stay tuned.</li>
                    <li>Invite friends and earn perks.</li>
                    <li>Check your profile for rewards and stats.</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

