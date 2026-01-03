import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { gameLibraryGetById } from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { Footer } from "../components/ui/footer";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

const stagger = {
  show: { transition: { staggerChildren: 0.12 } },
};


const resolveVideoUrl = (video) => {
  if (!video) return null;
  if (typeof video === "string") return resolveImageUrl(video);
  return resolveImageUrl(video?.url || video?.path || video?.src);
};


export default function Landing() {
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [mockGame, setMockGame] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadGame() {
      try {
        const game = await gameLibraryGetById(1);
        if (!cancelled) setMockGame(game || null);
      } catch (_) {
        if (!cancelled) setMockGame(null);
      }
    }
    loadGame();
    return () => {
      cancelled = true;
    };
  }, []);

  const mockMedia = useMemo(
    () => [
      { type: "image", label: "Main", src: "/images/BIKE1.PNG" },
      { type: "image", label: "Side", src: "/images/BIKE2.PNG" },
      { type: "image", label: "Detail", src: "/images/BIKE3.PNG" },
      { type: "image", label: "Accessories", src: "/images/BIKE4.PNG" },
    ],
    []
  );
  const activeMedia = mockMedia[activeMediaIndex] ?? mockMedia[0];
  const previewVideoUrl = useMemo(
    () => resolveVideoUrl(mockGame?.preview_video),
    [mockGame?.preview_video]
  );

  return (
    <div className="relative overflow-hidden bg-[#f7f1e8]">
      <div className="absolute -top-24 right-0 h-72 w-72 rounded-full bg-orange-200/60 blur-3xl" />
      <div className="absolute left-12 top-40 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-amber-200/50 blur-3xl" />

      <section className="relative flex min-h-[90vh] items-center justify-center px-4 sm:px-6 lg:px-8 pt-44 pb-16">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-0 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-orange-200 via-amber-100 to-emerald-200 opacity-70 blur-3xl" />
          <div className="absolute bottom-10 left-10 h-72 w-72 rounded-full bg-orange-300/40 blur-3xl" />
          <div className="absolute right-10 top-1/3 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(0,0,0,0.08),_transparent_55%)]" />
        </div>

        <div className="relative mx-auto w-full max-w-6xl">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="relative z-10 text-center space-y-8"
          >
            <motion.div variants={fadeUp} className="space-y-6">
              <motion.h1
                variants={fadeUp}
                className="text-5xl sm:text-6xl lg:text-7xl font-semibold text-neutral-900 leading-tight tracking-tight"
                style={{ fontFamily: "'Domine', serif" }}
              >
                List an item. Run a skill competition. Crown one winner.
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="mx-auto max-w-3xl text-xl sm:text-2xl text-neutral-700 leading-relaxed"
              >
                A Feud is a skill-based competition where players compete for a real item. Sellers list an item,
                choose a curated game, and invite players to compete. The best performance wins the prize, while
                payments are securely held in Stripe Connect escrow until delivery is confirmed.
              </motion.p>
            </motion.div>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-full bg-[#FB5C22] px-8 py-4 text-sm font-semibold text-white shadow-2xl hover:bg-[#e75420]"
                >
                  Start a Feud
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-full border border-neutral-900/40 px-8 py-4 text-sm font-semibold text-neutral-900 backdrop-blur hover:bg-neutral-900 hover:text-white"
                >
                  Browse upcoming Feuds
                </Link>
              </motion.div>
            </motion.div>

          </motion.div>
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
        <div
          className="rounded-3xl border border-neutral-200/70 bg-white/80 p-6 shadow-xl backdrop-blur"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          <div className="space-y-8">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] items-stretch">
              <div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 overflow-hidden rounded-full bg-neutral-200">
                  <img src="/images/avatar.jpeg" alt="@trackvault" className="h-full w-full object-cover" />
                </div>
                <div className="text-sm font-semibold text-neutral-900">@fatherpuccy</div>
              </div>
              <div className="mt-4 flex gap-4">
                <div className="w-20 space-y-3">
                  {mockMedia.map((item, index) => {
                    const isActive = index === activeMediaIndex;
                    return (
                      <button
                        key={`${item.type}-${item.label}-${index}`}
                        type="button"
                        onClick={() => setActiveMediaIndex(index)}
                        className={`h-16 w-20 overflow-hidden rounded-xl border transition ${
                          isActive
                            ? "border-orange-500 bg-orange-50"
                            : "border-neutral-200 bg-neutral-100 hover:border-neutral-300"
                        }`}
                      >
                        {item.src ? (
                          <img src={item.src} alt={item.label} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                            {item.type === "video" ? "Video" : "Image"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex-1 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100">
                  {activeMedia?.type === "video" && activeMedia?.src ? (
                    <video
                      src={activeMedia.src}
                      className="h-72 w-full object-cover"
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : activeMedia?.src ? (
                    <img src={activeMedia.src} alt={activeMedia.label} className="h-72 w-full object-cover" />
                  ) : (
                    <div className="h-72 bg-gradient-to-br from-neutral-200 via-neutral-300 to-neutral-100" />
                  )}
                </div>
              </div>
            </div>

              <div className="pt-14 flex flex-col">
                <h2 className="text-2xl font-semibold text-neutral-900" style={{ fontFamily: "'Vollkorn', serif" }}>
                  Carbon Frame Electric Bike
                </h2>
                <p className="mt-2 text-sm text-neutral-600">
                  Lightweight commuter e-bike with 80 mile range, hydraulic brakes, and a fast charger included.
                  This preview shows how a real Feud listing will appear for players.
                </p>
              <div className="mt-5">
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500">Item specifics</div>
                <ul className="mt-3 grid gap-2 text-sm text-neutral-600">
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Condition</span>
                    <span>Excellent</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Range</span>
                    <span>Up to 80 miles</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Motor</span>
                    <span>750W hub</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Battery</span>
                    <span>48V 14Ah</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="font-semibold text-neutral-900">Delivery</span>
                    <span>Seller arranged</span>
                  </li>
                </ul>
              </div>
                <div className="flex-1" />
              </div>
            </div>

            <div className="pt-6">
              <div className="flex items-center gap-4">
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500">Game</div>
                <div className="h-px flex-1 bg-neutral-200" />
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr] lg:items-start">
                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-900">
                  {previewVideoUrl ? (
                    <video
                      src={previewVideoUrl}
                      className="h-40 w-full object-cover"
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center text-xs font-semibold uppercase tracking-[0.3em] text-neutral-200">
                      Video
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-lg font-semibold text-neutral-900">
                    {mockGame?.title || "ASTRAY"}
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">
                    {mockGame?.description ||
                      "Drift through neon skylines and hit the cleanest lines. Fastest completion time wins."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-neutral-600">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold">Levels</span>
                      <span>{mockGame?.levels_count ?? 12}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold">Avg duration</span>
                      <span>{mockGame?.avg_duration_minutes ?? 8} min</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-sm text-neutral-600">
              <span className="text-neutral-900 font-semibold">Number of players</span>
              <span className="ml-2">3000</span>
            </div>
            <Link
              to="/login"
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#FB5C22] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#e75420]"
            >
              Join the Feud - $6
            </Link>
          </div>
        </div>
      </section>


      <Footer
        logo={<img src="/favicon.ico" alt="Feud favicon" className="h-20 w-auto" />}
        brandName="FEUD"
        socialLinks={[]}
        mainLinks={[
          { href: "/feuds", label: "Feuds" },
          { href: "/create", label: "Create" },
          { href: "/dashboard", label: "Dashboard" },
          { href: "/contact", label: "Contact" },
        ]}
        legalLinks={[
          { href: "/disclaimer", label: "Disclaimer" },
          { href: "/disclaimer", label: "Privacy" },
        ]}
        copyright={{
          text: "© 2026 FEUD",
          license: "All rights reserved",
        }}
      />
    </div>
  );
}
