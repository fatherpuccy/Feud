import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { feudGamingPlatformGetUpcomingGamesGET } from "../api/feudgamingplatformService";
import resolveImageUrl from "../lib/resolveImageUrl";

export default function NextGamesPanel({ onJoin, defaultOpen = false }) {
  const [loading, setLoading] = useState(false);
  const [games, setGames] = useState([]);
  const scrollRef = useRef(null);
  const [canUp, setCanUp] = useState(false);
  const [canDown, setCanDown] = useState(false);
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const count = games?.length || 0;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await feudGamingPlatformGetUpcomingGamesGET();
      const arr = Array.isArray(list) ? list : (list?.items || []);
      setGames(arr || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    setCanUp(el.scrollTop > 4);
    setCanDown(el.scrollTop < maxScroll - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateArrows();
    const onScroll = () => updateArrows();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(updateArrows);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [updateArrows]);

  const scrollByAmount = (dir) => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.round(el.clientHeight * 0.9) * dir;
    el.scrollBy({ top: amount, behavior: "smooth" });
  };

  const onWheel = () => {
    // Native vertical wheel behavior is fine; arrows update via scroll listener
  };

  return (
    <>
      {/* Toggle button always visible. Arrow points up when closed, down when open. */}
      <motion.button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 h-12 w-12 flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        aria-label={open ? "Close upcoming games" : "Open upcoming games"}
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

      {/* Closed hint chip */}
      {!open && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-40 select-none">
          <button
            onClick={() => setOpen(true)}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/20 text-white backdrop-blur border border-white/30 hover:bg-white/30 transition"
          >
            Upcoming Games{count ? ` • ${count}` : ""}
          </button>
        </div>
      )}

      {/* Slide-up Upcoming Games panel */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="upcoming-panel"
            className="fixed left-0 right-0 bottom-3 z-40"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="w-full px-4 sm:px-6 lg:px-8">
              <div className="group relative w-full bg-white/10 backdrop-blur-lg rounded-t-2xl shadow-lg border border-white/10 overflow-hidden">
                <div className="relative">
                  {/* Up/Down Arrows (SVG chevrons) for internal scrolling */}
                  <button
                    aria-label="Scroll up"
                    onClick={() => scrollByAmount(-1)}
                    className={`absolute left-1/2 -translate-x-1/2 top-2 z-10 transition-opacity duration-200 ${canUp ? 'opacity-70 hover:opacity-100' : 'opacity-0 pointer-events-none'} bg-transparent p-0 border-0`}
                  >
                    <span className="chevron-bounce">
                      <svg width="40" height="40" viewBox="0 0 24 24" className="chevron-svg">
                        <polyline points="6 14 12 8 18 14" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </button>
                  <button
                    aria-label="Scroll down"
                    onClick={() => scrollByAmount(1)}
                    className={`absolute left-1/2 -translate-x-1/2 bottom-2 z-10 transition-opacity duration-200 ${canDown ? 'opacity-70 hover:opacity-100' : 'opacity-0 pointer-events-none'} bg-transparent p-0 border-0`}
                  >
                    <span className="chevron-bounce">
                      <svg width="40" height="40" viewBox="0 0 24 24" className="chevron-svg" style={{ transform: 'rotate(180deg)' }}>
                        <polyline points="6 14 12 8 18 14" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </button>

                  {/* Scroll container */}
                  <div
                    ref={scrollRef}
                    onWheel={onWheel}
                    className="no-scrollbar overflow-y-auto overflow-x-hidden max-h-[45vh]"
                  >
                    <div className="flex flex-col items-stretch gap-3 p-3 sm:p-4">
                      {loading && (
                        <>
                          {[0,1,2,3,4].map((i) => (
                            <div key={i} className="w-full h-24 sm:h-28 bg-white/10 rounded-lg shadow animate-pulse" />
                          ))}
                        </>
                      )}
                      {!loading && games && games.length > 0 ? (
                        games.map((g) => {
                          const id = g?.id || g?.game_id;
                          const name = g?.title || g?.name || (id ? `Game #${id}` : 'Upcoming');
                          const prize = g?.prize || g?.prize_per_winner || 'TBA';
                          const winners = g?.winners || g?.num_winners || 1;
                          const start = g?.start_time || g?.start_at || g?.start;
                          const image = resolveImageUrl(
                            g?.picture ?? g?.thumbnail ?? g?.image_url ?? g?.banner ?? g?.cover ?? g?.image
                          );
                          return (
                            <div key={id || name} className="w-full bg-white/10 rounded-lg shadow-md hover:shadow-lg transition transform hover:-translate-y-0.5 overflow-hidden">
                              <div className="flex items-center gap-3 p-3">
                                {image ? (
                                  <img src={image} alt="Game" className="h-16 w-24 sm:h-20 sm:w-32 object-cover rounded" />
                                ) : (
                                  <div className="h-16 w-24 sm:h-20 sm:w-32 bg-white/10 rounded" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="text-white font-semibold truncate">{name}</div>
                                  <div className="mt-1 text-gray-300 text-xs sm:text-sm">Prize: {prize} • Winners: {winners}</div>
                                  <div className="text-gray-200 text-xs">{start ? new Date(start).toLocaleString() : 'TBA'}</div>
                                </div>
                                <button
                                  onClick={() => onJoin?.(id)}
                                  className="ml-2 px-3 py-1 rounded-md text-xs font-medium bg-primary-600 text-white hover:bg-primary-500"
                                >
                                  Join
                                </button>
                              </div>
                            </div>
                          );
                        })
                      ) : (!loading && (
                        <div className="text-gray-200/80">No upcoming games.</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}


