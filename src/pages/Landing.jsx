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
    <div className="relative overflow-hidden bg-[#f7f1e8] dark:bg-[#0b0b0b]">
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
                className="text-5xl sm:text-6xl lg:text-7xl font-semibold text-neutral-900 dark:text-neutral-100 leading-tight tracking-tight"
                style={{ fontFamily: "'Domine', serif" }}
              >
                List an item. Run a skill competition. Crown one winner.
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="mx-auto max-w-3xl text-xl sm:text-2xl text-neutral-700 dark:text-neutral-300 leading-relaxed"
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
                  className="inline-flex items-center rounded-full bg-[#FB5C22] px-16 py-5 text-xl font-semibold text-white shadow-2xl hover:bg-[#e75420]"
                >
                  Start a Feud
                </Link>
              </motion.div>
            </motion.div>

          </motion.div>
        </div>
      </section>

      <motion.section
        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.2 }}
      >
        <div
          className="rounded-3xl bg-white/80 p-6 shadow-xl backdrop-blur dark:bg-neutral-900/80"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          <div className="space-y-8">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] items-stretch">
              <div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                  <img src="/images/avatar.jpeg" alt="@trackvault" className="h-full w-full object-cover" />
                </div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">@fatherpuccy</div>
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
                            ? "border-orange-500 bg-orange-50 dark:bg-orange-500/20"
                            : "border-neutral-200 bg-neutral-100 hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800 dark:hover:border-neutral-500"
                        }`}
                      >
                        {item.src ? (
                          <img src={item.src} alt={item.label} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
                            {item.type === "video" ? "Video" : "Image"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex-1 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800">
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
                <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100" style={{ fontFamily: "'Vollkorn', serif" }}>
                  Carbon Frame Electric Bike
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                  Lightweight commuter e-bike with 80 mile range, hydraulic brakes, and a fast charger included.
                  This preview shows how a real Feud listing will appear for players.
                </p>
              <div className="mt-5">
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Item specifics</div>
                <ul className="mt-3 grid gap-2 text-sm text-neutral-600 dark:text-neutral-300">
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">Condition</span>
                    <span>Excellent</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">Range</span>
                    <span>Up to 80 miles</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">Motor</span>
                    <span>750W hub</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">Battery</span>
                    <span>48V 14Ah</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">Delivery</span>
                    <span>Seller arranged</span>
                  </li>
                </ul>
              </div>
                <div className="flex-1" />
              </div>
            </div>

            <div className="pt-6">
              <div className="flex items-center gap-4">
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Game</div>
                <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr] lg:items-start">
                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-900 dark:border-neutral-700">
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
                  <div className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                    {mockGame?.title || "ASTRAY"}
                  </div>
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                    {mockGame?.description ||
                      "Drift through neon skylines and hit the cleanest lines. Fastest completion time wins."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-neutral-600 dark:text-neutral-300">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold dark:text-neutral-100">Levels</span>
                      <span>{mockGame?.levels_count ?? 12}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold dark:text-neutral-100">Avg duration</span>
                      <span>{mockGame?.avg_duration_minutes ?? 8} min</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-300">
              <span className="text-neutral-900 font-semibold dark:text-neutral-100">Number of players</span>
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
      </motion.section>

      <motion.section
        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16"
        style={{ fontFamily: "'Inter', sans-serif" }}
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.2 }}
      >
        <div className="flex items-center gap-4">
          <div className="text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Referrals</div>
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
        </div>
          <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/10 dark:text-emerald-200">
                Free retry reward
              </div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-neutral-900 dark:text-neutral-100" style={{ fontFamily: "'Vollkorn', serif" }}>
                Turn invites into real entry credit.
              </h2>
              <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Every member gets a personalized referral link. When someone joins through your link and completes their
                first paid entry, the system records a verified referral. Each successful referral grants a free retry so
                you can keep playing after paid attempts. You can follow each invite from click to signup, and your rewards
                unlock as soon as the entry is confirmed.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Share your link",
                  text: "Send a unique URL from your dashboard or invite straight from a Feud page.",
                },
                {
                  step: "02",
                  title: "Friends compete",
                  text: "Referrals count once they verify their account and enter their first Feud.",
                },
                {
                  step: "03",
                  title: "Credits unlock",
                  text: "Successful referrals grant a free retry so players can keep pushing after paid attempts.",
                },
              ].map((item) => (
                <div key={item.step} className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/60">
                  <div className="text-xs font-semibold tracking-[0.3em] text-neutral-500 dark:text-neutral-400">{item.step}</div>
                  <div className="mt-3 text-base font-semibold text-neutral-900 dark:text-neutral-100">{item.title}</div>
                  <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-12 lg:mt-16 border-l border-neutral-300/70 pl-6 text-neutral-900 dark:border-neutral-700 dark:text-neutral-100">
            <div className="text-sm uppercase tracking-[0.3em] text-neutral-500 dark:text-neutral-400">How it works</div>
            <ul className="mt-4 space-y-7 text-sm text-neutral-700 dark:text-neutral-300">
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-orange-400" />
                  <span>Track every referral in your dashboard with a live status timeline.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Rewards trigger after the first verified entry to keep the system fair.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-amber-400" />
                  <span>Each successful referral adds a free retry after paid attempts, usable any time before the creator-specified end date.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-orange-400" />
                  <span>FEUDs are live immediately upon creation, and players can compete anytime until the end date set by the Feud creator.</span>
                </li>
              </ul>
              <div className="mt-6 rounded-xl border border-neutral-200 bg-white/80 p-4 text-sm text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-200">
                Share responsibly: referrals should be personal invites to players who will actually compete.
              </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.2 }}
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        <div className="flex items-center gap-4 mb-8">
          <div className="text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Terms &amp; Conditions</div>
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
        </div>
        <div className="rounded-3xl bg-white/80 p-8 shadow-xl backdrop-blur dark:bg-neutral-900/80">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <img src="/feud-logo.png" alt="FEUD" className="h-12 w-auto" />
              <h3 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Platform Rules &amp; Guidelines</h3>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2">
              {[
                {
                  title: "Skill-based games only",
                  body: "All games on Feud are 100% skill-based. Every player starts with the same level and conditions—no pay-to-win, no stat advantages.",
                },
                {
                  title: "Win by best completion time",
                  body: "Each game is a race for the best completion time. The player with the fastest valid completion is declared the winner.",
                },
                {
                  title: "Seller shipping responsibility",
                  body: "Sellers are solely responsible for shipping the prize item to the winner, including any handling and delivery arrangements.",
                },
                {
                  title: "Funds held until receipt",
                  body: "All funds are held in escrow until the winner confirms receipt of the item. Payouts occur only after confirmation.",
                },
                {
                  title: "Cancellation and refunds",
                  body: "Feuds can be cancelled at any time. All players who purchased a game pass will receive a refund if a feud is cancelled.",
                },
                {
                  title: "Immediate start, seller-set end time",
                  body: "Feuds go live the moment they are created. Sellers choose the end time and can adjust it while the feud is active.",
                },
                {
                  title: "Editing active feuds",
                  body: "Active feuds allow edits to title, description, item specifics, images, videos, and the end time. There is no upcoming mode.",
                },
                {
                  title: "Cloning feuds",
                  body: "Cloning creates a new feud with the same information. It does not restore or revert a previous feud.",
                },
                {
                  title: "Prohibited items",
                  body: "Items must be legal and ethical. Sellers offering items such as pornography, human trafficking, organ trafficking, gambling, or food will be permanently banned without appeal.",
                },
                {
                  title: "Not gambling",
                  body: "Feud is a skill-based competition platform, not a gambling company.",
                },
                {
                  title: "Platform commission",
                  body: "A 6% commission is taken from all feuds to cover platform services and operations.",
                },
              ].map((section) => (
                <div key={section.title} className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-900/60">
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">{section.title}</div>
                  <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{section.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-xl border border-neutral-200 bg-red-50/50 p-6 dark:border-neutral-700 dark:bg-red-500/5">
              <p className="text-sm font-semibold text-red-900 dark:text-red-200">
                All FEUD games are 100% skill-based; outcomes do not depend on randomness, chance, or gambling.
              </p>
              <p className="mt-3 text-sm text-red-800 dark:text-red-300">
                FEUD maintains strict standards for acceptable content. Any listing that contains unlawful, abusive, hateful, sexually explicit, exploitative, or otherwise unethical material will be removed. Users who post such content may have their accounts suspended or permanently banned.
              </p>
            </div>

            <Link
              to="/disclaimer"
              className="inline-block text-sm font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300 mt-4"
            >
              View full terms &amp; conditions →
            </Link>
          </div>
        </div>
      </motion.section>

      <motion.section
        className="relative mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8 pb-32"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.2 }}
      >
        <div className="mt-8 flex flex-col items-center text-center">
          <p className="mb-6 max-w-2xl text-xl sm:text-2xl text-neutral-700 dark:text-neutral-200">
            Players, jump into amazing challenges. Sellers, put your best items on a Feud and let the competition begin !
          </p>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-xl bg-[#FB5C22] px-14 py-5 text-lg font-semibold text-white shadow-xl transition hover:bg-[#e75420]"
            >
              Get started
            </Link>
          </motion.div>
        </div>
      </motion.section>


      <Footer
        logo={<img src="/favicon.ico" alt="Feud favicon" className="h-20 w-auto" />}
        brandName="FEUD"
        socialLinks={[]}
        mainLinks={[
          { href: "/dashboard", label: "Dashboard" },
        ]}
        legalLinks={[]}
        copyright={{
          text: "© 2026 FEUD",
          license: "All rights reserved",
        }}
      />
    </div>
  );
}









